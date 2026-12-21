import type { Request, RequestHandler } from "express";
import type { Device, Staff, StaffLevel } from "@prisma/client";
import { HttpError } from "../lib/httpError";
import { deviceFromToken } from "../services/deviceService";
import { staffFromToken } from "../services/authService";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      device: Device;
      staff: Staff;
      token: string;
    }
  }
}

const guard = (check: (req: Request) => Promise<void>): RequestHandler => (req, _res, next) => {
  check(req).then(() => next(), next);
};

/** Header X-Device-Token dari pendaftaran perangkat. */
export const requireDevice = guard(async (req) => {
  const d = await deviceFromToken(req.header("x-device-token") || "");
  if (!d) throw new HttpError(401, "Perangkat ini belum terdaftar. Masukkan kode kedai.", "DEVICE");
  req.device = d;
});

/** Header Authorization: Bearer <token>. Dipasang setelah requireDevice. */
export const requireStaff = guard(async (req) => {
  const h = req.header("authorization") || "";
  req.token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  const s = await staffFromToken(req.token, req.device.id);
  if (!s) throw new HttpError(401, "Sesi berakhir. Silakan masuk lagi.", "SESSION");
  req.staff = s;
});

export const requirePinSet = guard(async (req) => {
  if (req.staff.mustChangePin) throw new HttpError(403, "Buat PIN baru dulu.", "PIN");
});

export const requireLevel = (...levels: StaffLevel[]) =>
  guard(async (req) => {
    if (!levels.includes(req.staff.level)) throw new HttpError(403, "Akun ini tidak punya akses untuk tindakan ini.");
  });
