import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { connectDB } from "./setup/db.js";
import authRoutes from "./routes/auth.js";
import jsonRoutes from "./routes/json.js";

const app = express();

// Segurança básica
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || "*" }));
app.use(morgan("dev"));

// Limite global de requisições
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Parsers
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Rotas
app.use("/api/auth", authRoutes);
app.use("/api/json", jsonRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Rota não encontrada" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res
    .status(status)
    .json({ message: err.message || "Erro interno do servidor" });
});

const PORT = process.env.PORT || 3000;

// Iniciar
await connectDB();
app.listen(PORT, () => console.log(`✅ API rodando na porta: ${PORT}`));
