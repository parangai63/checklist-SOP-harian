import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth, useMe } from "./context/Auth";
import { LoadState } from "./components/ui";
import { GateFrame, Masuk, PinAwal } from "./pages/Gerbang";
import { Layout } from "./components/Layout";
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
