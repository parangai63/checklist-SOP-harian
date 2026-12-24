// Kerangka halaman: navigasi bawah di HP dan tablet tegak, sidebar yang bisa diringkas menjadi ikon di layar lebar.

import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUp, ChevronDown, ClipboardList, Gauge, LayoutGrid, LogOut, PanelLeftClose, PanelLeftOpen, UserRound, type LucideIcon } from "lucide-react";
import { LEVEL_LABEL } from "../api";
import { useLeave, useMe } from "../context/Auth";
import { activeHome, isCurrent, menuFor, rememberHome } from "../menu";
import { useIdleLock } from "../useIdleLock";
import { SyncBar } from "./SyncBar";
import { Notice } from "./ui";

const NAV = [
  { to: "/", label: "Tugas", icon: ClipboardList },
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/lainnya", label: "Lainnya", icon: LayoutGrid },
  { to: "/profil", label: "Profil", icon: UserRound },
];
/** Halaman berisi kartu, memakai ruang lebih lebar. Formulir dan bacaan tetap sempit supaya nyaman dibaca. */
const WIDE = ["/", "/dashboard", "/lainnya"];

const KEY = "sidebar-ringkas";
const readMini = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export function Layout() {
  const { pathname } = useLocation();
  const me = useMe();
  const nav = NAV.filter((n) => (n.to !== "/" || me.level !== "admin") && (n.to !== "/dashboard" || me.reviewer));
  const active = activeHome(me, pathname);
  const [mini, setMini] = useState(readMini);
  const { busy, error, leave } = useLeave();
  useIdleLock();
  useEffect(() => {
    rememberHome(pathname);
    // Pakai kurung kurawal: Chrome baru mengembalikan Promise dari scrollTo, dan React menganggapnya fungsi pembersih.
    window.scrollTo(0, 0);
  }, [pathname]);
  const toggle = () => {
    setMini(!mini);
    try {
      localStorage.setItem(KEY, mini ? "0" : "1");
    } catch {
      // Penyimpanan diblokir: pilihan berlaku sampai halaman dimuat ulang.
    }
  };
  const ToggleIcon = mini ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className={`lg:grid print:block ${mini ? "lg:grid-cols-[104px_minmax(0,1fr)]" : "lg:grid-cols-[296px_minmax(0,1fr)]"}`}>
      <nav
        aria-label="Menu utama"
        className="glass-bar glass-nav fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-xl gap-1 rounded-[20px] p-2 lg:hidden print:hidden"
      >
        {nav.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={active === to ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-semibold ${active === to ? "glass-pill" : "text-muted hover:bg-white/50 hover:text-ink"}`}
          >
            <Icon size={22} aria-hidden /> {label}
          </Link>
        ))}
      </nav>

      <aside id="sidebar" className="side-bar sticky top-3 m-3 hidden h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[20px] lg:flex print:hidden">
        <div className={`flex h-20 shrink-0 items-center gap-3 border-b border-paper/15 ${mini ? "justify-center" : "pl-5 pr-3"}`}>
          {!mini && (
            <>
              <img src="/logo-putih.png" alt="" width={44} height={44} />
              <p className="min-w-0 flex-1 leading-tight"><span className="block font-display text-lg font-bold tracking-tight">Kopi Parang</span><span className="block text-sm text-paper/80">Operasional</span></p>
            </>
          )}
          <button
            type="button"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-paper/85 hover:bg-white/10 hover:text-white"
            onClick={toggle}
            aria-expanded={!mini}
            aria-controls="sidebar"
            aria-label={mini ? "Tampilkan menu" : "Sembunyikan menu"}
            title={mini ? "Tampilkan menu" : "Sembunyikan menu"}
          >
            <ToggleIcon size={22} aria-hidden />
          </button>
        </div>
        <nav aria-label="Menu samping" className="flex-1 space-y-4 overflow-y-auto p-3 [scrollbar-color:rgb(243_235_226/0.35)_transparent] [scrollbar-width:thin]">
          <div>{nav.map((n) => <SideLink key={n.to} to={n.to} icon={n.icon} label={n.label} mini={mini} on={isCurrent(n.to, pathname)} />)}</div>
          {menuFor(me).map((g) => {
            const links = g.items.map((i) => <SideLink key={i.to} to={i.to} icon={i.icon} label={i.title} mini={mini} on={isCurrent(i.to, pathname)} />);
            if (mini) return <div key={g.id} role="group" aria-label={g.title} className="border-t border-paper/15 pt-4">{links}</div>;
            const on = g.items.some((i) => isCurrent(i.to, pathname));
            return (
              <details key={g.id} className="group" open={!g.only || on}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 text-sm font-semibold text-paper/80 hover:bg-white/10 hover:text-white [&::-webkit-details-marker]:hidden">
                  {g.title} <ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180" />
                </summary>
                {links}
              </details>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0">
        <div className="glass-bar sticky top-3 z-10 mr-3 mt-3 hidden h-16 items-center justify-end gap-4 rounded-[20px] pl-6 pr-2 lg:flex print:hidden">
          <div className="flex min-w-0 items-center gap-4">
            <p className="min-w-0 text-right leading-tight">
              <span className="block truncate font-bold">{me.name}</span>
              <span className="block text-sm text-muted">{LEVEL_LABEL[me.level]}</span>
            </p>
            <button type="button" className="btn btn-quiet px-4" disabled={busy} onClick={leave}><LogOut size={20} aria-hidden /> Keluar</button>
          </div>
        </div>
        <main className={`mx-auto w-full px-5 pb-36 pt-6 lg:px-10 lg:pb-12 lg:pt-8 ${WIDE.includes(pathname) ? "max-w-6xl" : "max-w-3xl"}`}>
          {error && <div className="mb-5 hidden lg:block"><Notice>{error}</Notice></div>}
          <SyncBar />
          <Outlet />
          <ToTop />
        </main>
      </div>
    </div>
  );
}

const SideLink = ({ to, icon: Icon, label, mini, on }: { to: string; icon: LucideIcon; label: string; mini: boolean; on: boolean }) => (
  <Link
    to={to}
    aria-current={on ? "page" : undefined}
    aria-label={mini ? label : undefined}
    title={mini ? label : undefined}
    className={`flex min-h-12 items-center gap-3 rounded-xl text-[15px] font-semibold leading-tight ${mini ? "justify-center" : "px-4"} ${on ? "side-pill" : "text-paper/85 hover:bg-white/10 hover:text-white"}`}
  >
    <Icon size={mini ? 22 : 20} className="shrink-0" aria-hidden /> {!mini && label}
  </Link>
);

/** Di ujung halaman yang panjang. Tidak melayang, supaya tidak menutupi tombol centang. */
function ToTop() {
  const mark = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const check = () => setLong((mark.current?.offsetTop ?? 0) > window.innerHeight * 2);
    const watch = new ResizeObserver(check);
    watch.observe(document.body);
    check();
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={mark} className="print:hidden">
      {long && (
        <button
          type="button"
          className="btn btn-quiet mt-8 w-full"
          onClick={() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        >
          <ArrowUp size={20} aria-hidden /> Ke atas
        </button>
      )}
    </div>
  );
}
