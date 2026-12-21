import { Component, type ReactNode } from "react";

/** Pengganti halaman kosong saat tampilan gagal. Error aslinya tetap tercatat di konsol oleh React. */
export class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
        <h1 className="text-[28px] leading-tight">Halaman ini gagal ditampilkan</h1>
        <p className="text-muted">Muat ulang dulu. Kalau masih terjadi, beri tahu admin halaman apa yang sedang dibuka.</p>
        <button className="btn btn-main" onClick={() => window.location.reload()}>Muat ulang</button>
      </main>
    );
  }
}
