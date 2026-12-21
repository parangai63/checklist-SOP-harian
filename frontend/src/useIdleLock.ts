import { useEffect } from "react";
import { lastTouch } from "./api";
import { useAuth, useMe } from "./context/Auth";

const LIMIT = 5 * 60_000;
const now = () => lastTouch.set(String(Date.now()));

/**
 * Perangkat milik kedai dipakai bergantian, jadi terkunci setelah 5 menit tidak disentuh.
 * Waktunya di localStorage supaya tetap berlaku setelah tab ditutup atau tablet tidur.
 */
export function useIdleLock() {
  const { shopDevice } = useMe();
  const { lock } = useAuth();
  useEffect(() => {
    if (!shopDevice) return;
    if (!lastTouch.get()) now(); // baru masuk
    const expired = () => Date.now() - Number(lastTouch.get()) > LIMIT;
    const check = () => {
      if (expired()) lock();
    };
    // Sentuhan pertama setelah lama diam mengunci, bukan memperpanjang.
    const touch = () => (expired() ? lock() : now());
    check();
    const t = setInterval(check, 10_000);
    const events = ["pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, touch, true));
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      events.forEach((e) => window.removeEventListener(e, touch, true));
      document.removeEventListener("visibilitychange", check);
    };
  }, [shopDevice, lock]);
}
