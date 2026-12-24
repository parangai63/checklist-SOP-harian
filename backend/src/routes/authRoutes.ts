import { Router } from "express";
import { handle } from "../lib/httpError";
import { requireDevice, requirePinSet, requireStaff } from "../middleware/auth";
import { changeOwnPin, login, loginNames, logout, signedIn } from "../services/authService";
import { changeOwnName } from "../services/staffService";

const r = Router();

r.get("/names", handle(async (_req, res) => res.json(await loginNames())));
r.post("/login", handle(async (req, res) => {
  const client = { deviceToken: req.header("x-device-token") || "", userAgent: req.header("user-agent") || "" };
  res.json(await login(req.body ?? {}, client));
}));
r.get("/me", requireDevice, requireStaff, handle(async (req, res) => res.json(await signedIn(req.staff, req.device))));
r.put("/pin", requireDevice, requireStaff, handle(async (req, res) => res.json(await changeOwnPin(req.staff, req.token, req.body ?? {}))));
r.put("/name", requireDevice, requireStaff, requirePinSet, handle(async (req, res) => res.json(await changeOwnName(req.staff, req.body ?? {}))));
r.post("/logout", requireDevice, requireStaff, handle(async (req, res) => {
  await logout(req.token);
  res.status(204).end();
}));

export default r;
