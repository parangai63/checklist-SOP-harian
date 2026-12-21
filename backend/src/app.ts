import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import adminRoutes from "./routes/adminRoutes";
import workRoutes from "./routes/workRoutes";
import { requireDevice, requireLevel, requirePinSet, requireStaff } from "./middleware/auth";
import { errorHandler } from "./lib/httpError";

const app = express();

app.disable("x-powered-by");
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
// Token dikirim lewat header, bukan cookie. Di production batasi dengan CORS_ORIGIN.
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(",").map((o) => o.trim()) } : undefined));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);

// Semua /api di bawah ini wajib dari perangkat yang dikenal, sudah login, dan sudah mengganti PIN awal.
app.use("/api", requireDevice, requireStaff, requirePinSet);
app.use("/api/admin", requireLevel("admin"), adminRoutes);
app.use("/api", workRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Alamat tidak ditemukan." });
});
app.use(errorHandler);

export default app;
