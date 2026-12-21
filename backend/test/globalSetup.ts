import { execSync } from "child_process";

// Tes mengosongkan tabel, jadi hanya boleh jalan di database yang namanya berakhiran _test.
export default function setup() {
  const url = process.env.TEST_DATABASE_URL || "postgresql://parang:parang@localhost:5434/operasional_test?schema=public";
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("Nama database tes harus berakhiran _test.");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url }, stdio: "pipe" });
}
