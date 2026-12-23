// Antrean saat sinyal putus: centang tugas dan sisa stok disimpan di perangkat, lalu dikirim saat tersambung.
// Absensi, kasir, dan approval sengaja tidak ikut: semuanya harus dipastikan server saat itu juga.

import { useSyncExternalStore } from "react";
import { ApiError, api, errorText, onReach, stored, type Def, type StockInput, type TickInput } from "./api";

type Base = { key: string; staffId: string; at: number; label: string };
export type TickJob = Base & { type: "tick"; run: Def; runId?: string; taskId: string; change: TickInput };
export type StockJob = Base & { type: "stock"; body: StockInput };
type Job = TickJob | StockJob;
type Failed = { key: string; staffId: string; label: string; reason: string };
type State = { offline: boolean; jobs: Job[]; failed: Failed[] };

const disk = stored("okp-antrean");
function load(): State {
  try {
    const v = JSON.parse(disk.get() || "{}");
    return { offline: false, jobs: v.jobs ?? [], failed: v.failed ?? [] };
  } catch {
    return { offline: false, jobs: [], failed: [] };
  }
}
let state = load();
const listeners = new Set<() => void>();
function set(change: Partial<State>) {
  state = { ...state, ...change };
  if (change.jobs || change.failed) disk.set(state.jobs.length || state.failed.length ? JSON.stringify({ jobs: state.jobs, failed: state.failed }) : "");
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useOffline = () => useSyncExternalStore(subscribe, () => state);
onReach((ok) => state.offline === ok && set({ offline: !ok }));

/** Gagal karena sinyal, jadi aman dicoba lagi nanti. */
export const isOffline = (e: unknown) => e instanceof ApiError && e.status === 0;

/** Isian yang sama menggantikan antrean sebelumnya. */
type NewJob = Omit<TickJob, "at"> | Omit<StockJob, "at">;
export const enqueue = (job: NewJob) => set({ jobs: [...state.jobs.filter((j) => j.key !== job.key), { ...job, at: Date.now() } as Job] });
export const dismissFailed = (staffId: string) => set({ failed: state.failed.filter((f) => f.staffId !== staffId) });

/** Setelah semua data dihapus, isian lama tidak punya tujuan lagi. */
export const clearQueue = () => set({ jobs: [], failed: [] });

async function send(j: Job) {
  if (j.type === "stock") return api.saveStock({ ...j.body, at: j.at });
  let id = j.runId;
  if (!id) { // tugas pribadi dan rutin yang belum pernah dimulai
    await api.startRun(j.run);
    id = (await api.run(j.run)).run!.id;
  }
  await api.tick(id, j.taskId, { ...j.change, at: j.at });
}

let sending = false;
/** Mengirim antrean milik staf yang sedang masuk, berurutan. Berhenti kalau sinyal putus lagi. */
export async function flush(staffId: string) {
  if (sending) return;
  sending = true;
  try {
    for (const j of state.jobs.filter((x) => x.staffId === staffId)) {
      const done = (failed = state.failed) => set({ jobs: state.jobs.filter((x) => x.key !== j.key || x.at !== j.at), failed }); // diubah lagi selagi dikirim: tetap antre
      try {
        await send(j);
        done();
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 500;
        if (status === 0 || status === 401 || status >= 500) return;
        done([...state.failed, { key: j.key, staffId, label: j.label, reason: errorText(e) }]);
      }
    }
  } finally {
    sending = false;
  }
}
