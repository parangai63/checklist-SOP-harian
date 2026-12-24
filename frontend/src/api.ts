// Semua panggilan ke backend lewat sini. Token perangkat tetap tersimpan setelah staf keluar.

export type Level = "admin" | "head" | "senior" | "junior";
export type Me = { id: string; name: string; level: Level; canSubHead: boolean; active: boolean; mustChangePin: boolean; version: number };
export type SignedIn = Me & { shopDevice: boolean; reviewer: boolean };
export type Staff = Me & { locked: boolean };
export type LoginName = Pick<Me, "id" | "name" | "level">;
export type Device = { id: string; label: string; isShop: boolean; createdAt: string; lastSeenAt: string; current: boolean };
export type Activity = { id: string; actorName: string; summary: string; changes: Record<string, [unknown, unknown]> | null; createdAt: string };

export type Attendance = {
  id: string; staffId: string; name?: string; bizDate: string; version: number; job: string; position: string; isHead: boolean; isCashier: boolean;
  clockIn: string; clockOut: string | null; minutes: number | null; shifts: string[]; late: boolean; autoOut: boolean;
  extend: "none" | "pending" | "ok" | "rejected"; extendBy: string | null; forgotOut: boolean;
  inCheck: string; inMeters: number | null; outCheck: string | null; outMeters: number | null; needsCheck: boolean; checkedBy: string | null; fixNote: string | null;
};
export type Def = { shift: string; stage: string; area: string };
export type Cash = {
  float: number; counted: number | null; tunai: number | null; edc: number | null; qris: number | null; compliment: number | null; tagihan: number | null;
  purchases: { name: string; amount: number }[]; supplies: Record<string, number>; change: string | null; battery: string | null; note: string;
  diff: number | null; reviewedBy: string | null; reviewNote: string | null; version: number;
};
export type CashInput = Omit<Cash, "float" | "diff" | "reviewedBy" | "reviewNote">;
export type CashSetup = { float: number; supplies: { id: string; label: string; unit: string; items: { id: string; name: string }[] }[] };
export type CashRow = { id: string; bizDate: string; shiftLabel: string; stage: string; ownerName: string; own: boolean; status: string; cash: Cash };
export type ShiftRef = { bizDate: string; shift: string; label: string };
export type StockNeed = { id: string; name: string; unit: string; kind: string; have: number; minimum: number; short: number };
export type StockItem = { id: string; name: string; unit: string; kind: string; minimum: number; shelfDays: number; targetDays: string; sku: string; active: boolean; version: number };
export type StockCountView = { bizDate: string; stage: string; label: string; values: Record<string, number>; note: string; byName: string; at: string; version: number; needs: StockNeed[] };
export type StockPage = {
  bizDate: string; items: Omit<StockItem, "targetDays" | "active" | "version">[]; needs: StockNeed[]; recipes: Record<string, string>; from: { label: string; bizDate: string } | null;
  stages: { stage: string; label: string; count: StockCountView | null; canFill: boolean }[]; currentStage: string;
  targets: { id: string; name: string; done: boolean; onTime: boolean }[];
  logs: { id: string; itemId: string; name: string; unit: string; qty: number; producedOn: string; expiresOn: string | null; batch: string; note: string; by: string; at: string; mine: boolean }[];
  onDuty: boolean; reviewer: boolean; recent: StockCountView[];
};
export type SupplyStatus = {
  id: string; name: string; label: string; unit: string; minimum: number; perDelivery: number; items: { id: string; name: string; active: boolean; now: number | null }[];
  total: number | null; level: "ok" | "low" | "empty" | "unknown"; counted: { bizDate: string; at: string; by: string; fromCash: boolean } | null;
  lastIn: string | null; nextIn: string | null; due: boolean;
};
export type SupplyPage = {
  today: string; reviewer: boolean; supplier: SupplyStatus;
  entries: { id: string; type: string; label: string; bizDate: string; at: string; by: string; total: number; batch: string; note: string; fromCash: boolean; items: { name: string; n: number }[]; canDelete: boolean }[];
  report: {
    from: string; to: string; pairs: number; lines: { item: string; name: string; in: number; returned: number; sold: number }[];
    mismatches: { bizDate: string; name: string; extra: number }[]; bill: { total: number; unpriced: string[] } | null;
  };
};
export type Supplier = {
  id: string; name: string; label: string; unit: string; intervalDays: number; minimum: number; perDelivery: number; price: number | null;
  items: { id: string; name: string; price: number | null; active: boolean }[]; active: boolean; version: number;
};
export type ReportRow = {
  id: string; type: "bl" | "kd" | "rs" | "ws" | "dp"; label: string; bizDate: string; at: string; shiftLabel: string; by: string; title: string; detail: string; note: string; photoId: string | null;
  amount: number | null; status: string; reviewedBy: string | null; reviewNote: string | null; canDelete: boolean; canReview: boolean; own: boolean;
};
export type Wallet = { filled: boolean; balance: number; low: boolean };
export type ReportPage = {
  month: string; today: string; canAdd: boolean; reviewer: boolean; wallet: Wallet; gramPerShot: number; problems: ReportRow[]; waiting: ReportRow[]; list: ReportRow[];
  items: { id: string; name: string; unit: string }[]; suggest: Record<string, string[]>; areas: { id: string; label: string }[]; reasons: { id: string; label: string }[];
  totals: { spent: number; broken: number; problems: number; beans: number; menu: number };
};
export type PatrolCheck = {
  id: string; area: string; areaLabel: string; bizDate: string; time: string; ok: boolean; issues: string[]; note: string; late: boolean; by: string; at: string;
  fixedBy: string | null; fixedAt: string | null; canDelete: boolean;
};
type Mark = { by: string; at: string } | null;
type SlotStatus = "soon" | "open" | "late" | "missed" | "done";
export type RefillArea = { area: string; label: string; checked: Mark; items: { name: string; filled: Mark }[] };
export type RoundsPage = {
  bizDate: string; onDuty: boolean; isHead: boolean; reviewer: boolean; canFix: boolean; issues: Record<string, string[]>; findings: PatrolCheck[];
  rounds: { slot: number; time: string; onTime: string; until: string; done: number; total: number; status: SlotStatus; areas: { area: string; label: string; status: SlotStatus; check: PatrolCheck | null; canFill: boolean }[] }[];
  headChecks: { area: string; label: string; shiftLabel: string; minimum: number; checks: PatrolCheck[]; canFill: boolean }[];
  refill: { shift: string; label: string; canFill: boolean; areas: RefillArea[] }[];
};
export type RestPerson = { id: string; name: string; state: "none" | "resting" | "done"; from: string | null; to: string | null; minutes: number; left: number; allowedBy: string | null; block: string };
export type RestView = { minutes: number; me: RestPerson; others: (RestPerson & { canAllow: boolean })[] };
type RoundSettings<T> = { version: number; onTime: number; until: number; rest: { opens: T; minutes: number }; areas: Record<string, { times: T[]; perShift: number; issues: string[]; refill: string[] }> };
export type RoundConfig = RoundSettings<number>;
type Line = { title: string; detail: string };
export type Recipe = { grind: number | null; dose: number | null; yield: number | null; water: number | null; temp: number | null; ice: number | null; preinfusion: number | null; time: string };
type Pour = { name: string; ml: number; at: string };
export type Calibration = {
  version: number; mode: "new" | "same" | "none"; status: string; statusLabel: string; recipe: Recipe; pours: Pour[]; text: string; ratio: string; taste: Record<string, string>; profile: string; note: string;
  by: string; byId: string; helper: string; when: string; bizDate: string; at: string; roastDate: string | null; confirms: { staffId: string; name: string; ok: boolean; note: string; at: string }[]; skippedBy: string | null; recals: number; reason: string;
};
export type CoffeeLine = {
  id: string; name: string; type: "esp" | "fil"; regular: boolean; note: string; required: boolean; state: "new" | "none" | "same" | "waiting" | "skipped" | "noted" | "ok"; diff: string[];
  entry: Calibration | null; previous: Calibration | null; standard: { recipe: Recipe; text: string } | null; roastDays: number | null; canSame: boolean; canTaste: boolean; canSkip: boolean; recal: boolean;
};
export type CoffeePage = {
  bizDate: string; shift: string; shiftLabel: string; onDuty: boolean; reviewer: boolean; due: string; overdue: boolean; tastes: Record<string, string>; reasons: Record<string, string>; people: string[];
  lines: CoffeeLine[]; beans: { shots: number; brews: number; grams: number };
};
export type CoffeeLineSetup = { id: string; name: string; type: "esp" | "fil"; regular: boolean; active: boolean; note: string; standard: Recipe; version: number };
type LineInput = Pick<CoffeeLineSetup, "name" | "regular" | "active" | "note" | "standard">;
export type CalibrationInput = { mode: string; version: number; recipe?: Recipe; pours?: Pour[]; taste?: Record<string, string>; status?: string; roastDate?: string; profile?: string; note?: string; helper?: string; reason?: string; reasonNote?: string };
export type CoffeeTodo = { missing: string[]; waiting: string[]; noted: string[] };
export type DocBody = { info: { label: string; value: string }[]; ingredients: { name: string; qty: string; unit: string }[]; sections: { title: string; items: { text: string; hint: string }[] }[]; note: string; itemId?: string; process?: Record<string, string> };
export type Doc = { id: string; title: string; group: string; locked: boolean; body: DocBody; blank: boolean; version: number; updatedBy: string | null; updatedAt: string | null };
export type DocList = { kind: string; label: string; canEdit: boolean; items: { id: string; name: string }[]; docs: Doc[];
  learners: { id: string; name: string; learnAll: boolean }[]; process: { id: string; label: string; options: { id: string; label: string }[] }[];
};
export type BeanNotes = { kinds: { id: string; label: string }[]; notes: { id: string; kind: string; text: string; hidden: boolean; by: string; at: string; canDelete: boolean }[] };
export type DocLog = { id: string; version: number; at: string; byName: string; reason: string; summary: string };
type MaintSetup = { every: number; unit: string; firstDue: string; weekday: number | null; window: number; cost: number; vendor: string };
/** Jadwal dan biaya hanya dikirim ke head dan admin. */
export type MaintItem = Partial<MaintSetup> & {
  id: string; kind: string; name: string; note: string; repeat: string; due: string | null; state: "late" | "due" | "next" | "done"; age: number; missed: number; last: string | null; grace: number; canFinish: boolean;
  doneToday: { id: string; by: string; at: string }[]; version?: number;
};
export type MaintPage = { today: string; reviewer: boolean; items: MaintItem[]; logs: { id: string; name: string; date: string; due: string; cost: number; vendor: string; note: string; by: string }[] };
type MaintInput = MaintSetup & { kind: string; name: string; note: string };
export type EventItem = {
  id: string; kind: string; label: string; title: string; date: string; start: number | null; end: number | null; time: string; shift: string; shiftLabel: string; important: boolean; note: string;
  guest: string; guests: number; phone: string; place: string; assigneeId: string | null; assigneeName: string | null; overdue: boolean; doneBy: string | null; doneAt: string | null; by: string; version: number;
  read: boolean; readCount: number; readers: number; unreadBy: string[]; canEdit: boolean; canFinish: boolean;
};
export type EventPage = { today: string; reviewer: boolean; people: { id: string; name: string }[]; open: EventItem[]; past: EventItem[] };
type EventInput = { kind: string; title: string; date: string; start: string; end: string; shift: string; important: boolean; note: string; guest: string; guests: number; phone: string; place: string; assigneeId: string };
type CustomerInput = { name: string; phone: string; birthday: string; favorite: string; preference: string; allergy: string; source: string; note: string };
export type Customer = CustomerInput & { id: string; birthdayIn: number | null; sourceLabel: string; since: string; by: string; version: number };
export type CustomerPage = { reviewer: boolean; sources: { id: string; label: string }[]; list: Customer[] };
export type Score = { done: number; total: number; percent: number | null; late: number; returned: number; unsent: number };
type Presence = { days: number; minutes: number; late: number; open: number; ticks: number; areas: number; returned: number };
export type Raport = {
  kind: string; from: string; to: string; today: string; prev: string; next: string | null; reviewer: boolean; people: { id: string; name: string }[]; person: { id: string; name: string } | null;
  shop: (Score & {
    before: number | null; days: (Score & { date: string })[]; areas: (Score & { area: string; label: string })[]; unsentList: string[]; team: (Presence & { id: string; name: string })[];
    cards: { title: string; value: string; detail: string; tone: "plain" | "ok" | "wait" | "bad"; to: string; empty: boolean }[];
  }) | null;
  own: (Presence & {
    lateAreas: number; others: Line[]; attendance: { date: string; in: string; out: string | null; minutes: number | null; late: boolean; autoOut: boolean }[];
    runs: { id: string; date: string; title: string; status: Run["status"]; late: boolean; returns: number }[];
    /** Hanya dikirim ke head dan admin. */
    patterns: { title: string; dates: string[] }[] | null;
  }) | null;
};
export type ShiftSummary = {
  coffee: { recipes: Line[]; missing: string[]; waiting: string[] };
  rounds: { findings: Line[]; missed: string[]; refilled: Line[]; unchecked: string[] };
  reports: { items: Line[]; problems: Line[]; balance: number | null };
  stock: { byName: string; note: string; needs: StockNeed[] } | null;
  done: number; total: number; unfinished: { title: string; left: number; total: number }[]; returned: { title: string; note: string | null }[];
  skipped: { title: string; reason: string | null; by: string; area: string }[]; cash: { diff: number | null; note: string; change: string | null } | null;
};
type HandoverNotes = { byName: string | null; at: string | null; version: number; notes: { id: string; label: string; head: boolean; value: string }[]; summary: ShiftSummary };
export type HandoverPage = { shift: string; shiftLabel: string; isHead: boolean; needRead: boolean; from: (ShiftRef & HandoverNotes) | null; own: HandoverNotes };
export type DayNote = { date: string; closed: boolean; note: string };
export type Rules = { times: Record<string, { start: number; due: number }>; float: number; calibrateBy: number };
export type Run = Def & {
  id: string; bizDate: string; shiftLabel: string; title: string; status: "working" | "submitted" | "approved" | "returned";
  ownerId: string; ownerName: string; helpers: string[]; early: boolean; late: boolean; returns: number; startedAt: string; submittedAt: string | null;
  reviewedBy: string | null; reviewNote: string | null; selfReview: boolean; confirmedBy: string | null;
  done: number; skipped: { title: string; reason: string | null; by: string }[]; total: number; cash: Cash | null;
};
export type AreaBoard = {
  area: string; label: string; current: string;
  stages: { stage: string; label: string; total: number; opens: string; opensMin: number; due: string | null; run: Run | null }[];
};
export type Progress = { total: number; done: number };
export type JobOption = { id: string; label: string; hours: string; block: string; late: boolean; start: number; positions: { id: string; label: string }[] };
export type Today = {
  learn: { id: string; title: string; text: string } | null;
  events: EventItem[];
  coffee: CoffeeTodo; maintenance: { todo: number; late: number; names: string[] };
  stock: { counted: boolean; needs: number }; reports: { problems: number; rejected: number };
  rounds: { due: { time: string; areas: string[]; late: boolean } | null; next: string | null; findings: number }; rest: RestView | null;
  bizDate: string; minutes: number; reviewer: boolean; dayNote: DayNote | null; duty: (Attendance & { canExtend: boolean }) | null; earlier: Attendance[]; checkIn: JobOption[] | null;
  boards: { shift: string; label: string; locked: boolean; handover: ShiftRef | null; areas: AreaBoard[]; personal: Progress; routine: Progress | null }[];
};
export type RunTask = { id: string; group: string; title: string; hint: string; tick: { done: boolean; reason: string | null; by: string; at: string } | null };
export type RunDetail = Def & {
  title: string; shiftLabel: string; free: boolean; block: string; handover: ShiftRef | null; cashSetup: CashSetup | null; stockReminder: boolean; isHead: boolean; opens: string | null; due: string | null; run: Run | null; tasks: RunTask[];
};
export type Dashboard = {
  events: EventItem[];
  coffee: CoffeeTodo; maintenance: MaintItem[];
  bizDate: string; isAdmin: boolean; placeSet: boolean; queue: (Run & { canReview: boolean; own: boolean })[]; selfReviews: Run[]; dayNote: DayNote | null;
  cashDiffs: (Run & { own: boolean })[]; supplies: SupplyStatus[]; stock: { counted: boolean; needs: StockNeed[] };
  purchases: ReportRow[]; problems: ReportRow[]; wallet: Wallet; rounds: { findings: PatrolCheck[]; missed: string[]; resting: string[] };
  attention: (Attendance & { own: boolean })[]; present: Attendance[]; boards: { shift: string; label: string; areas: AreaBoard[] }[];
};
export type MonthReport = {
  month: string; from: string; to: string; last: string; canFix: boolean; rows: Attendance[]; staff: { id: string; name: string }[];
  summary: { staffId: string; name: string; days: number; minutes: number; late: number; open: number; check: number }[];
};
export type Task = Omit<Def, "shift"> & { id: string; group: string; title: string; hint: string; fromDate: string | null; toDate: string | null; version: number };
export type Place = { lat: number; lng: number; radius: number };
export type Point = { lat: number; lng: number; accuracy: number };

export const LEVEL_LABEL: Record<Level, string> = { admin: "Admin", head: "Head bar", senior: "Senior bar", junior: "Junior bar" };

/** `at`: waktu isian dibuat, hanya untuk kiriman susulan setelah sinyal putus. */
export type TickInput = { status: "done" | "skipped" | ""; reason?: string; at?: number };
export type StockInput = { stage: string; values: Record<string, number>; note: string; version: number; at?: number };

const BASE = import.meta.env.VITE_API_URL || "";

export function stored(key: string) {
  // Cadangan di memori supaya app tetap jalan saat browser menolak localStorage.
  let memory = "";
  return {
    get: () => {
      try {
        return localStorage.getItem(key) || memory;
      } catch {
        return memory;
      }
    },
    set: (v: string) => {
      memory = v;
      try {
        if (v) localStorage.setItem(key, v);
        else localStorage.removeItem(key);
      } catch {
        // memori sudah terisi
      }
    },
  };
}
export const deviceToken = stored("okp-perangkat");
export const sessionToken = stored("okp-sesi");
/** Waktu sentuhan terakhir, untuk kunci otomatis di perangkat kedai. */
export const lastTouch = stored("okp-aktif");

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/** DEVICE: perangkat dicabut. SESSION: harus masuk lagi. PIN: harus membuat PIN baru. */
let onDenied: (code: string) => void = () => {};
export const setOnDenied = (fn: typeof onDenied) => {
  onDenied = fn;
};

/** Dipanggil setiap server terjangkau atau tidak. */
let reached: (ok: boolean) => void = () => {};
export const onReach = (fn: typeof reached) => {
  reached = fn;
};

// Salinan data terakhir supaya checklist, stok, dan resep tetap bisa dibuka saat sinyal putus. Kasir tidak disalin.
const COPY = "okp-salinan:";
const copyable = (method: string, path: string) => method === "GET" && /^\/(auth\/me$|today|stock|docs\?|runs\?)/.test(path) && !path.includes("area=ksr");
export function forgetCopies() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(COPY)).forEach((k) => localStorage.removeItem(k));
  } catch {
    // browser menolak localStorage, jadi memang tidak ada salinan
  }
}
function readCopy<T>(path: string): T | undefined {
  const raw = stored(COPY + path).get();
  if (!raw) return undefined;
  const c = JSON.parse(raw) as { at: number; data: T };
  return Date.now() - c.at < 12 * 3600_000 ? c.data : undefined;
}

async function request<T>(method: string, path: string, body?: unknown, read: "json" | "blob" = "json", extra: Record<string, string> = {}): Promise<T> {
  const session = sessionToken.get();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": body instanceof Blob ? "application/gzip" : "application/json" } : {}),
        ...extra,
        ...(deviceToken.get() ? { "X-Device-Token": deviceToken.get() } : {}),
        ...(session ? { Authorization: `Bearer ${session}` } : {}),
      },
      body: body instanceof Blob ? body : body !== undefined ? JSON.stringify(body) : undefined,
      // Sinyal lemah jangan membuat layar menunggu terus. POST diberi waktu lebih karena bisa membawa foto.
      signal: AbortSignal.timeout?.(method === "POST" || read === "blob" ? 60_000 : 15_000),
    });
  } catch {
    reached(false);
    const copy = copyable(method, path) ? readCopy<T>(path) : undefined;
    if (copy) return copy;
    throw new ApiError(0, "Tidak bisa terhubung ke server. Periksa sinyal lalu coba lagi.");
  }
  // Proxy yang tidak menemukan server juga berarti tidak terjangkau.
  if (res.status !== 502 && res.status !== 504) reached(true);
  if (res.status === 204) return undefined as T;
  if (res.ok && read === "blob") return (await res.blob()) as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Balasan dari sesi lama tidak boleh mengeluarkan sesi yang baru dibuat.
    if (data?.code && session === sessionToken.get()) onDenied(data.code);
    throw new ApiError(res.status, data?.message || "Server sedang bermasalah. Coba lagi sebentar.", data?.code);
  }
  if (copyable(method, path) && session === sessionToken.get()) stored(COPY + path).set(JSON.stringify({ at: Date.now(), data }));
  return data as T;
}

export const api = {
  names: () => request<LoginName[]>("GET", "/auth/names"),
  login: (staffId: string, pin: string) => request<{ token: string; staff: SignedIn; deviceToken?: string }>("POST", "/auth/login", { staffId, pin }),
  me: () => request<SignedIn>("GET", "/auth/me"),
  /** Hanya mengecek sinyal. */
  ping: () => request<unknown>("GET", "/auth/me?cek"),
  changePin: (newPin: string, oldPin?: string) => request<Me>("PUT", "/auth/pin", { newPin, oldPin }),
  changeName: (name: string) => request<Me>("PUT", "/auth/name", { name }),
  logout: () => request<void>("POST", "/auth/logout"),

  today: () => request<Today>("GET", "/today"),
  dashboard: () => request<Dashboard>("GET", "/dashboard"),
  attendance: (month: string, staffId: string, cycle: boolean) => request<MonthReport>("GET", `/attendance?${new URLSearchParams({ month, staffId, cycle: cycle ? "1" : "" })}`),
  checkIn: (b: { jobHour: string; position: string; location: Point | null }) => request<void>("POST", "/attendance/check-in", b),
  checkOut: (pin: string, location: Point | null) => request<void>("POST", "/attendance/check-out", { pin, location }),
  cancelCheckIn: (pin: string) => request<void>("POST", "/attendance/cancel", { pin }),
  requestExtend: () => request<void>("POST", "/attendance/extend"),
  decideExtend: (id: string, ok: boolean) => request<void>("POST", `/attendance/${id}/extend`, { ok }),
  confirmPresence: (id: string) => request<void>("POST", `/attendance/${id}/confirm`),
  fixAttendance: (id: string, b: { clockIn?: string; clockOut?: string; reason: string; version: number }) => request<void>("PATCH", `/attendance/${id}`, b),

  run: (d: Def) => request<RunDetail>("GET", `/runs?${new URLSearchParams(d)}`),
  startRun: (d: Def) => request<void>("POST", "/runs", d),
  cancelRun: (id: string) => request<void>("DELETE", `/runs/${id}`),
  tick: (runId: string, taskId: string, b: TickInput) =>
    request<void>("PUT", `/runs/${runId}/ticks/${encodeURIComponent(taskId)}`, b),
  submitRun: (id: string) => request<void>("POST", `/runs/${id}/submit`),
  takeOver: (id: string) => request<void>("POST", `/runs/${id}/take-over`),
  reviewRun: (id: string, ok: boolean, note?: string) => request<void>("POST", `/runs/${id}/review`, { ok, note }),
  confirmRun: (id: string) => request<void>("POST", `/runs/${id}/confirm`),

  saveCash: (id: string, b: CashInput) => request<void>("PUT", `/runs/${id}/cash`, b),
  reviewDiff: (id: string, diff: number, note: string) => request<void>("POST", `/runs/${id}/cash/review`, { diff, note }),
  cashReport: (month: string) => request<{ month: string; rows: CashRow[] }>("GET", `/cash?month=${month}`),

  handover: (shift: string) => request<HandoverPage>("GET", `/handover?shift=${encodeURIComponent(shift)}`),
  saveHandover: (shift: string, notes: Record<string, string>, version: number) => request<void>("PUT", "/handover", { shift, notes, version }),
  readHandover: (shift: string) => request<void>("POST", "/handover/read", { shift }),

  stock: () => request<StockPage>("GET", "/stock"),
  saveStock: (b: StockInput) => request<void>("PUT", "/stock/count", b),
  addPrep: (b: { itemId: string; qty: number; producedOn: string; expiresOn: string; batch: string; note: string }) => request<void>("POST", "/stock/prep", b),
  cancelPrep: (id: string) => request<void>("DELETE", `/stock/prep/${id}`),
  supplies: () => request<SupplyStatus[]>("GET", "/supplies"),
  supply: (id: string, range: { from?: string; to?: string }) => request<SupplyPage>("GET", `/supplies/${encodeURIComponent(id)}?${new URLSearchParams(range)}`),
  addSupplyEntry: (id: string, b: { type: string; quantities: Record<string, number>; batch: string; note: string; date?: string; time?: string }) =>
    request<void>("POST", `/supplies/${encodeURIComponent(id)}/entries`, b),
  cancelSupplyEntry: (id: string) => request<void>("DELETE", `/supply-entries/${encodeURIComponent(id)}`),
  stockItems: () => request<StockItem[]>("GET", "/admin/stock-items"),
  createStockItem: (b: Omit<StockItem, "id" | "version">) => request<void>("POST", "/admin/stock-items", b),
  updateStockItem: (id: string, b: Omit<StockItem, "id">) => request<void>("PATCH", `/admin/stock-items/${encodeURIComponent(id)}`, b),
  suppliers: () => request<Supplier[]>("GET", "/admin/suppliers"),
  createSupplier: (b: Omit<Supplier, "id" | "version">) => request<void>("POST", "/admin/suppliers", b),
  updateSupplier: (id: string, b: Omit<Supplier, "id">) => request<void>("PATCH", `/admin/suppliers/${encodeURIComponent(id)}`, b),

  reports: (month: string) => request<ReportPage>("GET", `/reports?month=${month}`),
  addReport: (b: { type: string; kind?: string; item: string; itemId?: string; qty?: number; area?: string; reason?: string; note: string; photo?: string }) => request<void>("POST", "/reports", b),
  cancelReport: (id: string) => request<void>("DELETE", `/reports/${id}`),
  solveReport: (id: string, done: boolean, note?: string) => request<void>("POST", `/reports/${id}/solve`, { done, note }),
  addPurchase: (b: { key: string; item: string; amount: number; note: string; photo: string }) => request<void>("POST", "/purchases", b),
  cancelPurchase: (id: string) => request<void>("DELETE", `/purchases/${id}`),
  reviewPurchase: (id: string, ok: boolean, note?: string) => request<void>("POST", `/purchases/${id}/review`, { ok, note }),
  addWallet: (b: { type: string; amount: number; note: string }) => request<void>("POST", "/wallet", b),
  cancelWallet: (id: string) => request<void>("DELETE", `/wallet/${id}`),
  rounds: () => request<RoundsPage>("GET", "/rounds"),
  addRound: (b: { area: string; slot: number | null; ok: boolean; issues?: string[]; note?: string }) => request<void>("POST", "/rounds", b),
  fixRound: (id: string) => request<void>("POST", `/rounds/${id}/fix`),
  cancelRound: (id: string) => request<void>("DELETE", `/rounds/${id}`),
  setRefill: (b: { area: string; shift: string; item: string; on: boolean }) => request<void>("PUT", "/refill", b),
  startRest: (attendanceId?: string) => request<void>("POST", "/rest/start", { attendanceId }),
  endRest: () => request<void>("POST", "/rest/end"),
  roundConfig: () => request<RoundConfig>("GET", "/admin/rounds"),
  setRoundConfig: (b: RoundSettings<string>) => request<void>("PUT", "/admin/rounds", b),

  coffee: () => request<CoffeePage>("GET", "/coffee"),
  saveCalibration: (lineId: string, b: CalibrationInput) => request<void>("PUT", `/coffee/${encodeURIComponent(lineId)}`, b),
  tasteCalibration: (lineId: string, b: { ok: boolean; note: string; version: number }) => request<void>("POST", `/coffee/${encodeURIComponent(lineId)}/confirm`, b),
  skipTasting: (lineId: string) => request<void>("POST", `/coffee/${encodeURIComponent(lineId)}/skip`),
  calibrationHistory: (lineId: string) => request<{ name: string; rows: (Calibration & { id: string })[] }>("GET", `/coffee/${encodeURIComponent(lineId)}/history`),
  coffeeLines: () => request<CoffeeLineSetup[]>("GET", "/coffee-lines"),
  createCoffeeLine: (b: LineInput) => request<void>("POST", "/coffee-lines", b),
  updateCoffeeLine: (id: string, b: LineInput & { version: number }) => request<void>("PATCH", `/coffee-lines/${encodeURIComponent(id)}`, b),
  docs: (kind: string) => request<DocList>("GET", `/docs?kind=${encodeURIComponent(kind)}`),
  docHistory: (id: string) => request<DocLog[]>("GET", `/docs/${encodeURIComponent(id)}/history`),
  setLearner: (id: string, open: boolean) => request<void>("PUT", `/learners/${encodeURIComponent(id)}`, { open }),
  beanNotes: (docId: string) => request<BeanNotes>("GET", `/docs/${encodeURIComponent(docId)}/notes`),
  addBeanNote: (docId: string, b: { kind: string; text: string; hidden: boolean }) => request<void>("POST", `/docs/${encodeURIComponent(docId)}/notes`, b),
  deleteBeanNote: (id: string) => request<void>("DELETE", `/bean-notes/${id}`),
  createDoc: (b: { kind: string; title: string; group: string; body: DocBody }) => request<{ id: string }>("POST", "/docs", b),
  updateDoc: (id: string, b: { version: number; reason: string } & ({ title: string; group: string; body: DocBody } | { remove: true })) => request<void>("PATCH", `/docs/${encodeURIComponent(id)}`, b),
  maintenance: () => request<MaintPage>("GET", "/maintenance"),
  createMaintenance: (b: MaintInput) => request<void>("POST", "/maintenance", b),
  updateMaintenance: (id: string, b: { version: number } & (MaintInput | { remove: true })) => request<void>("PATCH", `/maintenance/${encodeURIComponent(id)}`, b),
  finishMaintenance: (id: string, b: { due: string; note: string; date?: string; cost?: number; vendor?: string }) => request<void>("POST", `/maintenance/${encodeURIComponent(id)}/done`, b),
  cancelMaintenance: (logId: string) => request<void>("DELETE", `/maintenance-logs/${logId}`),
  events: () => request<EventPage>("GET", "/events"),
  createEvent: (b: EventInput) => request<void>("POST", "/events", b),
  updateEvent: (id: string, b: { version: number } & (EventInput | { remove: true })) => request<void>("PATCH", `/events/${id}`, b),
  readEvents: (ids: string[]) => request<void>("POST", "/events/read", { ids }),
  finishEvent: (id: string, done: boolean) => request<void>("POST", `/events/${id}/done`, { done }),
  customers: () => request<CustomerPage>("GET", "/customers"),
  createCustomer: (b: CustomerInput & { consent: boolean }) => request<void>("POST", "/customers", b),
  updateCustomer: (id: string, b: CustomerInput & { version: number }) => request<void>("PATCH", `/customers/${id}`, b),
  removeCustomer: (id: string) => request<void>("DELETE", `/customers/${id}`),
  raport: (q: { period: string; date: string; staffId: string }) => request<Raport>("GET", `/raport?${new URLSearchParams(q)}`),
  photo: (id: string) => request<Blob>("GET", `/photos/${id}`, undefined, "blob"),

  rules: () => request<Rules>("GET", "/admin/rules"),
  setRules: (b: { times: Record<string, { start: string; due: string }>; float: number; calibrateBy: string }) => request<void>("PUT", "/admin/rules", b),
  days: () => request<DayNote[]>("GET", "/admin/days"),
  setDay: (d: DayNote) => request<void>("PUT", `/admin/days/${d.date}`, { closed: d.closed, note: d.note }),
  tasks: () => request<Task[]>("GET", "/admin/tasks"),
  createTask: (b: { stage: string; area: string; group: string; title: string; hint: string; date: string }) => request<Task>("POST", "/admin/tasks", b),
  updateTask: (id: string, b: { group: string; title: string; hint: string; version: number }) =>
    request<void>("PATCH", `/admin/tasks/${encodeURIComponent(id)}`, b),
  endTask: (id: string, date: string | null, version: number) => request<void>("PUT", `/admin/tasks/${encodeURIComponent(id)}/end`, { date, version }),
  place: () => request<Place | null>("GET", "/admin/location"),
  setPlace: (location: Point | null, radius: number) => request<void>("PUT", "/admin/location", { location, radius }),
  setDeviceKind: (id: string, isShop: boolean) => request<void>("PATCH", `/admin/devices/${id}`, { isShop }),

  staff: () => request<Staff[]>("GET", "/admin/staff"),
  createStaff: (b: { name: string; level: Level; canSubHead: boolean }) => request<{ staff: Staff; pin: string }>("POST", "/admin/staff", b),
  updateStaff: (id: string, b: Partial<Pick<Staff, "name" | "level" | "canSubHead" | "active">> & { version: number }) =>
    request<Staff>("PATCH", `/admin/staff/${encodeURIComponent(id)}`, b),
  resetPin: (id: string) => request<{ pin: string }>("POST", `/admin/staff/${encodeURIComponent(id)}/reset-pin`),
  devices: () => request<Device[]>("GET", "/admin/devices"),
  revokeDevice: (id: string) => request<void>("DELETE", `/admin/devices/${id}`),
  attendanceExcel: (month: string, staffId: string, cycle: boolean) => request<Blob>("GET", `/exports/attendance?${new URLSearchParams({ month, staffId, cycle: cycle ? "1" : "" })}`, undefined, "blob"),
  /** Berkas Excel satu bulan. */
  excel: (what: "cash" | "purchases" | "waste", month: string) => request<Blob>("GET", `/exports/${what}?month=${month}`, undefined, "blob"),
  supplyExcel: (id: string, range: { from: string; to: string }) => request<Blob>("GET", `/exports/supplies/${encodeURIComponent(id)}?${new URLSearchParams(range)}`, undefined, "blob"),
  backup: () => request<Blob>("GET", "/admin/backup", undefined, "blob"),
  restore: async (file: Blob, pin: string) => {
    const r = await request<{ madeAt: string; rows: number; staff: number }>("POST", "/admin/restore", file, "json", { "X-Pin": pin });
    forgetCopies();
    return r;
  },
  reset: async (scope: "records" | "all", phrase: string, pin: string) => {
    await request<void>("POST", scope === "all" ? "/admin/reset" : "/admin/reset-records", { phrase, pin });
    forgetCopies();
  },
  activity: () => request<Activity[]>("GET", "/admin/activity"),
};

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");
