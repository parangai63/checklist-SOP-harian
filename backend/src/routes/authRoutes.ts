import { Router } from "express";
import { handle } from "../lib/httpError";
import { requireDevice, requireStaff } from "../middleware/auth";
import { registerDevice } from "../services/deviceService";
import { changeOwnPin, login, loginNames, logout, signedIn } from "../services/authService";
import { toPublicStaff } from "../services/staffService";

const r = Router();

r.post("/device", handle(async (req, res) => res.status(201).json(await registerDevice(req.body ?? {}, req.ip || "?"))));
r.get("/names", requireDevice, handle(async (_req, res) => res.json(await loginNames())));
r.post("/login", requireDevice, handle(async (req, res) => res.json(await login(req.body ?? {}, req.device))));
r.get("/me", requireDevice, requireStaff, handle(async (req, res) => res.json(await signedIn(req.staff, req.device))));
r.put("/pin", requireDevice, requireStaff, handle(async (req, res) => res.json(await changeOwnPin(req.staff, req.token, req.body ?? {}))));
r.post("/logout", requireDevice, requireStaff, handle(async (req, res) => {
  await logout(req.token);
  res.status(204).end();
}));

export default r;
