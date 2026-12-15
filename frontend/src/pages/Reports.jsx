import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

const REPORT_TEMPLATES = [
  {
    title: "Profit & Loss Statement",
    scope: "Sales, Cost of Goods Sold & Operating Expenses",
    description:
      "Tracks net store profitability across selected date ranges once sales and expense ledgers are enabled.",
    status: "Upcoming Module",
  },
  {
    title: "VAT & Tax Summary",
    scope: "Input vs Output VAT Register",
    description:
      "Prepares monthly VAT filing totals directly from purchase bills and customer POS invoices.",
    status: "Upcoming Module",
  },
  {
    title: "Customer Credit (Khata) Ageing",
    scope: "Receivables & Overdue Reminders",
    description:
      "Groups unpaid customer balances by 7, 15, 30, and 60+ day buckets for faster collection.",
    status: "Upcoming Module",
  },
  {
    title: "Demand Forecast & Reorder Plan",
    scope: "Inventory Velocity & Low-Stock Thresholds",
    description:
      "Combines your live product stock levels with sales velocity to recommend timely supplier reorders.",
    status: "Linked with Inventory",
  },
];

export default function Reports() {
  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Analytics &amp; Compliance
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Reports Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Preview of Bizora&apos;s financial and inventory reporting suite.
            Live stock metrics are available today on the Inventory page.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button as={Link} to="/products">
            Open Live Inventory
          </Button>
          <Button as={Link} to="/dashboard" variant="outline">
            Back to Dashboard
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {REPORT_TEMPLATES.map((report) => (
          <Card key={report.title} className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-brand-700">
                  {report.scope}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {report.status}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                {report.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {report.description}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </Container>
  );
}
