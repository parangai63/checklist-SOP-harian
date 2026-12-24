import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, api, deviceToken, errorText, forgetCopies, lastTouch, sessionToken, setOnDenied, type SignedIn } from "../api";

type State =
  | { step: "loading" }
  | { step: "offline"; message: string }
  | { step: "login"; notice?: string }
  | { step: "ready"; me: SignedIn };

type Auth = {
  state: State;
  retry: () => void;
  /** newDevice: token perangkat, hanya ada saat pertama kali masuk di perangkat ini. */
  signedIn: (token: string, me: SignedIn, newDevice?: string) => void;
  setMe: (change: Partial<SignedIn>) => void;
  signOut: () => Promise<void>;
  /** Kunci otomatis: layar langsung tertutup walau server sedang tidak terjangkau. */
  lock: () => void;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ step: "loading" });

  const start = useCallback(async () => {
    if (!deviceToken.get() || !sessionToken.get()) return setState({ step: "login" });
    setState({ step: "loading" });
    try {
      setState({ step: "ready", me: await api.me() });
    } catch (e) {
      // 401 sudah ditangani onDenied. Selain itu sesi dibiarkan supaya bisa dicoba lagi.
      if (!(e instanceof ApiError && e.status === 401)) setState({ step: "offline", message: errorText(e) });
    }
  }, []);

  useEffect(() => {
    setOnDenied((code) => {
      if (code === "DEVICE") {
        deviceToken.set("");
        sessionToken.set("");
        setState({ step: "login", notice: "Akses perangkat ini dicabut admin. Silakan masuk lagi." });
      } else if (code === "SESSION") {
        sessionToken.set("");
        setState({ step: "login", notice: "Sesi berakhir. Silakan masuk lagi." });
      } else if (code === "PIN") {
        setState((s) => (s.step === "ready" ? { step: "ready", me: { ...s.me, mustChangePin: true } } : s));
      }
    });
    void start();
  }, [start]);

  const value = useMemo<Auth>(
    () => ({
      state,
      retry: () => void start(),
      signedIn: (token, me, newDevice) => {
        if (newDevice) deviceToken.set(newDevice);
        lastTouch.set("");
        forgetCopies(); // salinan milik orang sebelumnya
        sessionToken.set(token);
        setState({ step: "ready", me });
      },
      setMe: (change) => setState((s) => (s.step === "ready" ? { step: "ready", me: { ...s.me, ...change } } : s)),
      lock: () => {
        void api.logout().catch(() => {});
        forgetCopies();
        sessionToken.set("");
        setState({ step: "login", notice: "Terkunci karena 5 menit tidak dipakai." });
      },
      signOut: async () => {
        // Gagal karena sinyal: tampilkan ke pengguna, karena sesi di server belum berakhir.
        await api.logout();
        forgetCopies();
        sessionToken.set("");
        setState({ step: "login" });
      },
    }),
    [state, start],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth dipakai di luar AuthProvider");
  return v;
}

/** Tombol Keluar, dipakai di Profil dan bilah atas. */
export function useLeave() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const leave = async () => {
    setBusy(true);
    setError("");
    try {
      await signOut();
      navigate("/", { replace: true }); // orang berikutnya mulai dari Tugas
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  return { busy, error, leave };
}

/** Akun yang sedang masuk. Hanya untuk halaman setelah login. */
export function useMe() {
  const { state } = useAuth();
  if (state.step !== "ready") throw new Error("Belum masuk");
  return state.me;
}
