import dotenv from "dotenv";
dotenv.config();

import app from "./app";

const PORT = Number(process.env.PORT) || 4200;

app.listen(PORT, () => {
  console.log(`Backend Operasional Kopi Parang: http://localhost:${PORT}`);
});
