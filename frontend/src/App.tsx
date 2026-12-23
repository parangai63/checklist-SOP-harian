import { NavLink, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { ClipboardList, Gauge, LayoutGrid, UserRound } from "lucide-react";
import { useEffect } from "react";
import { useAuth, useMe } from "./context/Auth";
import { LoadState } from "./components/ui";
import { GateFrame, Masuk, PinAwal } from "./pages/Gerbang";
import { SyncBar } from "./components/SyncBar";
import { useIdleLock } from "./useIdleLock";
import { Lainnya, Profil } from "./pages/Umum";
import TugasPage from "./pages/Tugas";
import AreaPage from "./pages/Area";
import DashboardPage from "./pages/Dashboard";
import AbsensiPage from "./pages/Absensi";
import KelolaTugasPage from "./pages/KelolaTugas";
import LokasiPage from "./pages/Lokasi";
import KasirPage from "./pages/Kasir";
import SerahTerimaPage from "./pages/SerahTerima";
import { JamPage, LiburPage, QrPage } from "./pages/Pengaturan";
import StokPage from "./pages/Stok";
import StokSupplierPage from "./pages/StokSupplier";
import { AturBahanPage, AturSupplierPage } from "./pages/AturStok";
import LaporanPage from "./pages/Laporan";
import KelilingPage from "./pages/Keliling";
import AturKelilingPage from "./pages/AturKeliling";
import KalibrasiPage from "./pages/Kalibrasi";
import AturBeansPage from "./pages/AturBeans";
import DokumenPage from "./pages/Dokumen";
import MaintenancePage from "./pages/Maintenance";
import InfoPage from "./pages/Info";
import PelangganPage from "./pages/Pelanggan";
import RaportPage from "./pages/Raport";
import StafPage from "./pages/Staf";
import PerangkatPage from "./pages/Perangkat";
import RiwayatPage from "./pages/Riwayat";
import CadanganPage from "./pages/Cadangan";
import PulihkanDataPage from "./pages/PulihkanData";
import HapusDataPage from "./pages/HapusData";

const NAV = [
  { to: "/", label: "Tugas", icon: ClipboardList },
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/lainnya", label: "Lainnya", icon: LayoutGrid },
  { to: "/profil", label: "Profil", icon: UserRound },
];

const SUBPAGES = ["/staf", "/perangkat", "/riwayat", "/cadangan", "/hapus-data", "/hapus-catatan", "/pulihkan-data", "/absensi", "/daftar-tugas", "/lokasi", "/kasir", "/jam", "/libur", "/qr", "/bahan", "/supplier", "/atur-keliling", "/pelanggan", "/raport"];

function Layout() {
  const { pathname } = useLocation();
  const me = useMe();
  const nav = NAV.filter((n) => (n.to !== "/" || me.level !== "admin") && (n.to !== "/dashboard" || me.reviewer));
  useIdleLock();
  useEffect(() => {
    // Pakai kurung kurawal: Chrome baru mengembalikan Promise dari scrollTo, dan React menganggapnya fungsi pembersih.
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr]">
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-10 flex gap-1 bg-espresso p-2 print:hidden pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-4"
      >
        <div className="mb-6 hidden items-center gap-3 lg:flex">
          <img src="/logo-putih.png" alt="" width={44} height={44} />
          <p className="font-bold leading-tight text-paper">Kopi Parang<span className="block text-sm font-normal text-paper/75">Operasional</span></p>
        </div>
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-semibold lg:min-h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${
                isActive || (to === "/lainnya" && SUBPAGES.includes(pathname)) || (to === "/" && /^\/(tugas\/|serah-terima\/|stok|laporan|keliling|kalibrasi|atur-beans|dokumen|maintenance|info)/.test(pathname)) ? "bg-paper text-espresso" : "text-paper/80 hover:bg-white/10"
              }`
            }
          >
            <Icon size={22} aria-hidden /> {label}
          </NavLink>
        ))}
      </nav>
      <main className="mx-auto w-full max-w-3xl px-5 pb-32 pt-6 lg:px-10 lg:pb-12 lg:pt-10">
        <SyncBar />
        <Outlet />
      </main>
    </div>
  );
}

/** Admin tidak mengerjakan checklist, jadi halaman utamanya Dashboard. */
const Home = () => (useMe().level === "admin" ? <Navigate to="/dashboard" replace /> : <TugasPage />);
const AdminOnly = () => (useMe().level === "admin" ? <Outlet /> : <Navigate to="/" replace />);

export default function App() {
  const { state, retry } = useAuth();
  if (state.step === "loading") return <GateFrame><LoadState error="" retry={retry} /></GateFrame>;
  if (state.step === "offline") return <GateFrame><LoadState error={state.message} retry={retry} /></GateFrame>;
  if (state.step === "login") return <Masuk notice={state.notice} />;
  if (state.me.mustChangePin) return <PinAwal />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="tugas/:shift/:stage/:area" element={<AreaPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="serah-terima/:shift" element={<SerahTerimaPage />} />
        <Route path="stok" element={<StokPage />} />
        <Route path="stok/:id" element={<StokSupplierPage />} />
        <Route path="laporan" element={<LaporanPage />} />
        <Route path="keliling" element={<KelilingPage />} />
        <Route path="kalibrasi" element={<KalibrasiPage />} />
        <Route path="atur-beans" element={<AturBeansPage />} />
        <Route path="dokumen/:kind" element={<DokumenPage />} />
        <Route path="maintenance" element={<MaintenancePage />} />
        <Route path="info" element={<InfoPage />} />
        <Route path="pelanggan" element={<PelangganPage />} />
        <Route path="raport" element={<RaportPage />} />
        <Route path="kasir" element={<KasirPage />} />
        <Route path="absensi" element={<AbsensiPage />} />
        <Route path="lainnya" element={<Lainnya />} />
        <Route path="profil" element={<Profil />} />
        <Route element={<AdminOnly />}>
          <Route path="daftar-tugas" element={<KelolaTugasPage />} />
          <Route path="bahan" element={<AturBahanPage />} />
          <Route path="supplier" element={<AturSupplierPage />} />
          <Route path="atur-keliling" element={<AturKelilingPage />} />
          <Route path="jam" element={<JamPage />} />
          <Route path="libur" element={<LiburPage />} />
          <Route path="qr" element={<QrPage />} />
          <Route path="lokasi" element={<LokasiPage />} />
          <Route path="staf" element={<StafPage />} />
          <Route path="perangkat" element={<PerangkatPage />} />
          <Route path="riwayat" element={<RiwayatPage />} />
          <Route path="cadangan" element={<CadanganPage />} />
          <Route path="pulihkan-data" element={<PulihkanDataPage />} />
          <Route path="hapus-data" element={<HapusDataPage key="all" scope="all" />} />
          <Route path="hapus-catatan" element={<HapusDataPage key="records" scope="records" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
