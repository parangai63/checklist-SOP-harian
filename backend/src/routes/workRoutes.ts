import { Router } from "express";
import type { Request } from "express";
import { handle } from "../lib/httpError";
import * as att from "../services/attendanceService";
import * as cash from "../services/cashService";
import * as coffee from "../services/coffeeService";
import * as customer from "../services/customerService";
import * as doc from "../services/docService";
import * as event from "../services/eventService";
import * as xls from "../services/exportService";
import * as handover from "../services/handoverService";
import * as maint from "../services/maintenanceService";
import { getPhoto } from "../services/photoService";
import { raport } from "../services/raportService";
import * as report from "../services/reportService";
import * as round from "../services/roundService";
import * as run from "../services/runService";
import * as stock from "../services/stockService";
import * as supply from "../services/supplyService";

const r = Router();
/** Tindakan tanpa isi balasan; layar memuat ulang datanya sendiri. */
const act = (fn: (req: Request) => Promise<unknown>) =>
  handle(async (req, res) => {
    await fn(req);
    res.status(204).end();
  });

r.get("/today", handle(async (req, res) => res.json(await run.today(req.staff))));
r.get("/dashboard", handle(async (req, res) => res.json(await run.dashboard(req.staff))));

r.get("/attendance", handle(async (req, res) => res.json(await att.monthReport(req.staff, req.query))));
r.post("/attendance/check-in", act((q) => att.checkIn(q.staff, q.device, q.body ?? {})));
r.post("/attendance/check-out", act((q) => att.checkOut(q.staff, q.device, q.body ?? {})));
r.post("/attendance/cancel", act((q) => att.cancelCheckIn(q.staff, q.body ?? {})));
r.post("/attendance/extend", act((q) => att.requestExtend(q.staff)));
r.post("/attendance/:id/extend", act((q) => att.decideExtend(q.params.id, q.body?.ok, q.staff)));
r.post("/attendance/:id/confirm", act((q) => att.confirmPresence(q.params.id, q.staff)));
r.patch("/attendance/:id", act((q) => att.fixAttendance(q.params.id, q.body ?? {}, q.staff)));

r.get("/runs", handle(async (req, res) => res.json(await run.runDetail(req.staff, req.query))));
r.post("/runs", act((q) => run.startRun(q.staff, q.body ?? {})));
r.delete("/runs/:id", act((q) => run.cancelRun(q.staff, q.params.id)));
r.put("/runs/:id/ticks/:taskId", act((q) => run.tick(q.staff, q.params.id, q.params.taskId, q.body ?? {})));
r.post("/runs/:id/submit", act((q) => run.submitRun(q.staff, q.params.id)));
r.post("/runs/:id/take-over", act((q) => run.takeOver(q.staff, q.params.id)));
r.post("/runs/:id/review", act((q) => run.reviewRun(q.staff, q.params.id, q.body ?? {})));
r.post("/runs/:id/confirm", act((q) => run.confirmSelfReview(q.staff, q.params.id)));

r.put("/runs/:id/cash", act((q) => run.saveCash(q.staff, q.params.id, q.body ?? {})));
r.post("/runs/:id/cash/review", act((q) => cash.reviewDiff(q.staff, q.params.id, q.body ?? {})));
r.get("/cash", handle(async (req, res) => res.json(await cash.cashReport(req.staff, req.query))));

r.get("/handover", handle(async (req, res) => res.json(await run.handoverPage(req.staff, req.query))));
r.put("/handover", act((q) => handover.saveNotes(q.staff, q.body ?? {})));
r.post("/handover/read", act((q) => handover.markRead(q.staff, q.body ?? {})));

r.get("/stock", handle(async (req, res) => res.json(await stock.stockPage(req.staff))));
r.put("/stock/count", act((q) => stock.saveCount(q.staff, q.body ?? {})));
r.post("/stock/prep", act((q) => stock.addPrep(q.staff, q.body ?? {})));
r.delete("/stock/prep/:id", act((q) => stock.cancelPrep(q.staff, q.params.id)));

r.get("/supplies", handle(async (_req, res) => res.json(await supply.supplyList())));
r.get("/supplies/:id", handle(async (req, res) => res.json(await supply.supplyPage(req.staff, req.params.id, req.query))));
r.post("/supplies/:id/entries", act((q) => supply.addEntry(q.staff, q.params.id, q.body ?? {})));
r.delete("/supply-entries/:id", act((q) => supply.cancelEntry(q.staff, q.params.id)));

r.get("/reports", handle(async (req, res) => res.json(await report.reportPage(req.staff, req.query))));
r.post("/reports", act((q) => report.addReport(q.staff, q.body ?? {})));
r.delete("/reports/:id", act((q) => report.cancelReport(q.staff, q.params.id)));
r.post("/reports/:id/solve", act((q) => report.solveReport(q.staff, q.params.id, q.body ?? {})));
r.post("/purchases", act((q) => report.addPurchase(q.staff, q.body ?? {})));
r.delete("/purchases/:id", act((q) => report.cancelPurchase(q.staff, q.params.id)));
r.post("/purchases/:id/review", act((q) => report.reviewPurchase(q.staff, q.params.id, q.body ?? {})));
r.post("/wallet", act((q) => report.addWallet(q.staff, q.body ?? {})));
r.delete("/wallet/:id", act((q) => report.cancelWallet(q.staff, q.params.id)));

r.get("/rounds", handle(async (req, res) => res.json(await round.roundsPage(req.staff))));
r.post("/rounds", act((q) => round.addCheck(q.staff, q.body ?? {})));
r.post("/rounds/:id/fix", act((q) => round.fixCheck(q.staff, q.params.id)));
r.delete("/rounds/:id", act((q) => round.cancelCheck(q.staff, q.params.id)));
r.put("/refill", act((q) => round.setRefill(q.staff, q.body ?? {})));
r.post("/rest/start", act((q) => round.startRest(q.staff, q.body ?? {})));
r.post("/rest/end", act((q) => round.endRest(q.staff)));

r.get("/coffee", handle(async (req, res) => res.json(await coffee.coffeePage(req.staff))));
r.put("/coffee/:lineId", act((q) => coffee.saveCalibration(q.staff, q.params.lineId, q.body ?? {})));
r.post("/coffee/:lineId/confirm", act((q) => coffee.confirmCalibration(q.staff, q.params.lineId, q.body ?? {})));
r.post("/coffee/:lineId/skip", act((q) => coffee.skipTasting(q.staff, q.params.lineId)));
r.get("/coffee/:lineId/history", handle(async (req, res) => res.json(await coffee.lineHistory(req.params.lineId))));
r.get("/coffee-lines", handle(async (req, res) => res.json(await coffee.listLines(req.staff))));
r.post("/coffee-lines", act((q) => coffee.createLine(q.staff, q.body ?? {})));
r.patch("/coffee-lines/:id", act((q) => coffee.updateLine(q.staff, q.params.id, q.body ?? {})));

r.get("/docs", handle(async (req, res) => res.json(await doc.listDocs(req.staff, req.query))));
r.post("/docs", handle(async (req, res) => res.status(201).json(await doc.createDoc(req.staff, req.body ?? {}))));
r.patch("/docs/:id", act((q) => doc.updateDoc(q.staff, q.params.id, q.body ?? {})));
r.get("/docs/:id/history", handle(async (req, res) => res.json(await doc.docHistory(req.staff, req.params.id))));
r.put("/learners/:id", act((q) => doc.setLearner(q.staff, q.params.id, q.body ?? {})));
r.get("/docs/:id/notes", handle(async (req, res) => res.json(await doc.listNotes(req.staff, req.params.id))));
r.post("/docs/:id/notes", act((q) => doc.addNote(q.staff, q.params.id, q.body ?? {})));
r.delete("/bean-notes/:id", act((q) => doc.deleteNote(q.staff, q.params.id)));

r.get("/maintenance", handle(async (req, res) => res.json(await maint.maintenancePage(req.staff))));
r.post("/maintenance", act((q) => maint.createMaintenance(q.staff, q.body ?? {})));
r.patch("/maintenance/:id", act((q) => maint.updateMaintenance(q.staff, q.params.id, q.body ?? {})));
r.post("/maintenance/:id/done", act((q) => maint.finishMaintenance(q.staff, q.params.id, q.body ?? {})));
r.delete("/maintenance-logs/:id", act((q) => maint.cancelMaintenanceLog(q.staff, q.params.id)));

r.get("/events", handle(async (req, res) => res.json(await event.eventPage(req.staff))));
r.post("/events", act((q) => event.createEvent(q.staff, q.body ?? {})));
r.post("/events/read", act((q) => event.readEvents(q.staff, q.body ?? {})));
r.patch("/events/:id", act((q) => event.updateEvent(q.staff, q.params.id, q.body ?? {})));
r.post("/events/:id/done", act((q) => event.finishEvent(q.staff, q.params.id, q.body ?? {})));

r.get("/customers", handle(async (req, res) => res.json(await customer.customerPage(req.staff))));
r.post("/customers", act((q) => customer.createCustomer(q.staff, q.body ?? {})));
r.patch("/customers/:id", act((q) => customer.updateCustomer(q.staff, q.params.id, q.body ?? {})));
r.delete("/customers/:id", act((q) => customer.removeCustomer(q.staff, q.params.id)));

r.get("/raport", handle(async (req, res) => res.json(await raport(req.staff, req.query))));

/** Berkas Excel. Nama berkasnya ditentukan layar. */
const excel = (fn: (req: Request) => Promise<Buffer>) =>
  handle(async (req, res) => {
    const file = await fn(req);
    res.set("Cache-Control", "private, no-store").type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(file);
  });
r.get("/exports/attendance", excel((q) => xls.exportAttendance(q.staff, q.query)));
r.get("/exports/cash", excel((q) => xls.exportCash(q.staff, q.query)));
r.get("/exports/purchases", excel((q) => xls.exportPurchases(q.staff, q.query)));
r.get("/exports/waste", excel((q) => xls.exportWaste(q.staff, q.query)));
r.get("/exports/supplies/:id", excel((q) => xls.exportSupply(q.staff, q.params.id, q.query)));

r.get("/photos/:id", handle(async (req, res) => {
  const data = await getPhoto(req.params.id);
  res.set({ "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" }).send(data);
}));

export default r;
