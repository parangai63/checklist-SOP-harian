// Semua route di sini khusus admin (dipasang di app.ts).

import express, { Router, type Request } from "express";
import prisma from "../prismaClient";
import { handle } from "../lib/httpError";
import { makeBackup } from "../services/backupService";
import { resetAll, resetRecords } from "../services/resetService";
import { restoreOnline } from "../services/restoreService";
import { listDevices, revokeDevice, setDeviceKind } from "../services/deviceService";
import { createStaff, listStaff, resetPin, updateStaff } from "../services/staffService";
import { getPlace, setPlace } from "../services/locationService";
import { getRules, listDayNotes, setDayNote, setRules } from "../services/settingsService";
import { getRounds, setRounds } from "../services/roundService";
import { createItem, listItems, updateItem } from "../services/stockService";
import { createSupplier, listSuppliers, updateSupplier } from "../services/supplyService";
import { createTask, endTask, listTasks, updateTask } from "../services/taskService";

const r = Router();
const done = (fn: (req: Request) => Promise<unknown>) =>
  handle(async (req, res) => {
    await fn(req);
    res.status(204).end();
  });

r.get("/staff", handle(async (_req, res) => res.json(await listStaff())));
r.post("/staff", handle(async (req, res) => res.status(201).json(await createStaff(req.body ?? {}, req.staff))));
r.patch("/staff/:id", handle(async (req, res) => res.json(await updateStaff(req.params.id, req.body ?? {}, req.staff))));
r.post("/staff/:id/reset-pin", handle(async (req, res) => res.json(await resetPin(req.params.id, req.staff))));

r.get("/devices", handle(async (req, res) => res.json((await listDevices()).map((d) => ({ ...d, current: d.id === req.device.id })))));
r.delete("/devices/:id", handle(async (req, res) => {
  await revokeDevice(req.params.id, req.staff);
  res.status(204).end();
}));
r.patch("/devices/:id", handle(async (req, res) => {
  await setDeviceKind(req.params.id, req.body?.isShop, req.staff);
  res.status(204).end();
}));

r.get("/location", handle(async (_req, res) => res.json(await getPlace())));
r.put("/location", handle(async (req, res) => {
  await setPlace(req.body ?? {}, req.staff);
  res.status(204).end();
}));

r.get("/tasks", handle(async (_req, res) => res.json(await listTasks())));
r.post("/tasks", handle(async (req, res) => res.status(201).json(await createTask(req.body ?? {}, req.staff))));
r.patch("/tasks/:id", handle(async (req, res) => {
  await updateTask(req.params.id, req.body ?? {}, req.staff);
  res.status(204).end();
}));
r.put("/tasks/:id/end", handle(async (req, res) => {
  await endTask(req.params.id, req.body ?? {}, req.staff);
  res.status(204).end();
}));

r.get("/rules", handle(async (_req, res) => res.json(await getRules())));
r.put("/rules", handle(async (req, res) => {
  await setRules(req.body ?? {}, req.staff);
  res.status(204).end();
}));
r.get("/rounds", handle(async (_req, res) => res.json(await getRounds())));
r.put("/rounds", done((q) => setRounds(q.body ?? {}, q.staff)));
r.get("/days", handle(async (_req, res) => res.json(await listDayNotes())));
r.put("/days/:date", handle(async (req, res) => {
  await setDayNote(req.params.date, req.body ?? {}, req.staff);
  res.status(204).end();
}));

r.get("/stock-items", handle(async (_req, res) => res.json(await listItems())));
r.post("/stock-items", done((q) => createItem(q.body ?? {}, q.staff)));
r.patch("/stock-items/:id", done((q) => updateItem(q.params.id, q.body ?? {}, q.staff)));
r.get("/suppliers", handle(async (_req, res) => res.json(await listSuppliers())));
r.post("/suppliers", done((q) => createSupplier(q.body ?? {}, q.staff)));
r.patch("/suppliers/:id", done((q) => updateSupplier(q.params.id, q.body ?? {}, q.staff)));

r.get("/backup", handle(async (req, res) => {
  res.type("application/gzip").send(await makeBackup(req.staff));
}));

r.post("/reset-records", done((q) => resetRecords(q.staff, q.body ?? {})));
r.post("/reset", done((q) => resetAll(q.staff, q.device.id, q.token, q.body ?? {})));

// Berkasnya dikirim mentah, PIN lewat header. Vercel menolak kiriman di atas 4,5 MB.
const RESTORE_LIMIT = "4mb";
r.post("/restore", express.raw({ type: "application/gzip", limit: RESTORE_LIMIT }), handle(async (req, res) => res.json(await restoreOnline(req.staff, req.body, req.header("x-pin")))));

r.get("/activity", handle(async (_req, res) => res.json(await prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }))));

export default r;
