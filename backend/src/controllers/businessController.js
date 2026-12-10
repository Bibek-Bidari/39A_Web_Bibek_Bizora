import { AppError } from "../utils/appError.js";
import { findBusinessOverviewByUserId } from "../models/businessModel.js";

const PLATFORM_MODULES = [
  {
    key: "sales-pos",
    title: "Sales & Offline POS",
    description:
      "Fast billing with barcode scanning, VAT invoices, and offline-first sync.",
    status: "Ready",
  },
  {
    key: "inventory",
    title: "Multi-Branch Inventory",
    description:
      "Batch-level stock tracking, FEFO priority, and inter-branch transfers.",
    status: "Ready",
  },
  {
    key: "purchases",
    title: "Purchases & Suppliers",
    description:
      "Manage supplier orders, goods received, and payable balances.",
    status: "Ready",
  },
  {
    key: "customers",
    title: "Customers & Credit Khata",
    description:
      "Track customer credit limits, receivables ageing, and due reminders.",
    status: "Ready",
  },
  {
    key: "accounting",
    title: "Expenses & Double-Entry Accounting",
    description:
      "Automated journal entries from sales, purchases, expenses, and payments.",
    status: "Ready",
  },
  {
    key: "reports",
    title: "Reports & Demand Forecasting",
    description:
      "Profit and loss, balance sheet, VAT summaries, and smart reorder alerts.",
    status: "Ready",
  },
];

export async function getOverview(req, res) {
  const overview = await findBusinessOverviewByUserId(req.userId);
  if (!overview) {
    throw new AppError("Business profile not found", 404);
  }

  res.json({
    ...overview,
    modules: PLATFORM_MODULES,
  });
}
