import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { initDb } from "./src/config/initDb.js";
import { logger } from "./src/middleware/logger.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { protect } from "./src/middleware/authMiddleware.js";
import authRoutes from "./src/routes/authRoutes.js";
import businessRoutes from "./src/routes/businessRoutes.js";
import productRoutes from "./src/routes/productRoutes.js";
import teamRoutes from "./src/routes/teamRoutes.js";

const app = express();
const PORT = process.env.PORT || 8000;

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use(logger);

app.get("/", (req, res) => {
  res.send("Bizora backend API is running");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Server is healthy",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/business", protect, businessRoutes);
app.use("/api/products", protect, productRoutes);
app.use("/api/team", protect, teamRoutes);

app.get("/api/about", (req, res) => {
  res.json({
    project: "Bizora",
    version: "v1.0.0",
  });
});

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Server started on ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting server:", error);
  }
}

start();
