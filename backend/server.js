import "dotenv/config";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { UPLOAD_ROOT } from "./src/config/config.js";
import { ensureUploadDirectories } from "./src/utils/files.js";
import { initDb } from "./src/config/initDb.js";
import { logger } from "./src/middleware/logger.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { protect } from "./src/middleware/authMiddleware.js";
import authRoutes from "./src/routes/authRoutes.js";
import profileRoutes from "./src/routes/profileRoutes.js";
import businessRoutes from "./src/routes/businessRoutes.js";
import productRoutes from "./src/routes/productRoutes.js";
import invoiceRoutes from "./src/routes/invoiceRoutes.js";
import purchaseRoutes from "./src/routes/purchaseRoutes.js";
import supplierRoutes from "./src/routes/supplierRoutes.js";
import customerRoutes from "./src/routes/customerRoutes.js";
import expenseRoutes from "./src/routes/expenseRoutes.js";
import accountingRoutes from "./src/routes/accountingRoutes.js";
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

ensureUploadDirectories();
app.use(
  "/uploads/avatars",
  express.static(path.join(UPLOAD_ROOT, "avatars"), { maxAge: "7d" }),
);
app.use(
  "/uploads/products",
  express.static(path.join(UPLOAD_ROOT, "products"), { maxAge: "7d" }),
);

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
app.use("/api/profile", profileRoutes);
app.use("/api/business", protect, businessRoutes);
app.use("/api/products", protect, productRoutes);
app.use("/api/invoices", protect, invoiceRoutes);
app.use("/api/purchases", protect, purchaseRoutes);
app.use("/api/suppliers", protect, supplierRoutes);
app.use("/api/customers", protect, customerRoutes);
app.use("/api/expenses", protect, expenseRoutes);
app.use("/api/accounting", protect, accountingRoutes);
app.use("/api/team", protect, teamRoutes);

app.get("/api/about", (req, res) => {
  res.json({
    project: "Bizora",
    version: "v1.1.0",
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
