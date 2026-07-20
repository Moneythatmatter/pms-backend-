import "dotenv/config";
import cors from "cors";
import express from "express";
import frontOfficeRoutes from "./routes/front-office.js";

const app = express();
const PORT = Number(process.env.PORT) || 5001;

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "PMS API is running", version: "1.0.0" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/front-office", frontOfficeRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
