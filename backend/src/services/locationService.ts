// Memastikan staf berada di kedai saat absen dari HP pribadi. Koordinat staf hanya dipakai untuk
// menghitung jarak, tidak pernah disimpan.

import type { Device } from "@prisma/client";
import prisma from "../prismaClient";
import { distance } from "../engine/rules";
import { badRequest } from "../lib/httpError";
import { type Actor, logActivity } from "../lib/activity";

const KEY = "shopLocation";
const MAX_ACCURACY = 150; // di atas ini posisi terlalu kasar untuk dipercaya

type Place = { lat: number; lng: number; radius: number };
type Point = { lat: number; lng: number; accuracy: number };

const num = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
function readPoint(v: unknown): Point | null {
  const p = v as Point | null | undefined;
  return p && num(p.lat, -90, 90) && num(p.lng, -180, 180) && num(p.accuracy, 0, 1e7) ? p : null;
}

export async function getPlace(): Promise<Place | null> {
  return ((await prisma.setting.findUnique({ where: { key: KEY } }))?.value as Place | undefined) ?? null;
}

export async function setPlace(body: { location?: unknown; radius?: unknown }, actor: Actor) {
  const p = readPoint(body.location);
  if (!p) throw badRequest("Lokasi tidak terbaca. Izinkan akses lokasi lalu coba lagi.");
  if (p.accuracy > 100) throw badRequest(`Ketelitian lokasi masih ${Math.round(p.accuracy)} meter. Coba di dekat jendela atau di luar, memakai HP.`);
  if (!num(body.radius, 50, 500)) throw badRequest("Radius harus 50 sampai 500 meter.");
  const value = { lat: p.lat, lng: p.lng, radius: body.radius as number };
  await prisma.$transaction([
    prisma.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } }),
    logActivity(prisma, actor, { action: "update", entity: "settings", summary: `Mengatur titik lokasi kedai, radius ${value.radius} meter` }),
  ]);
}

export async function checkPresence(device: Device, location: unknown): Promise<{ check: string; meters: number | null; trusted: boolean }> {
  if (device.isShop) return { check: "kedai", meters: null, trusted: true };
  const place = await getPlace();
  if (!place) return { check: "tanpa_titik", meters: null, trusted: false };
  const p = readPoint(location);
  if (!p) return { check: "tanpa_lokasi", meters: null, trusted: false };
  const meters = distance(p, place);
  if (p.accuracy > MAX_ACCURACY) return { check: "tidak_teliti", meters, trusted: false };
  return meters <= place.radius ? { check: "gps", meters, trusted: true } : { check: "jauh", meters, trusted: false };
}
