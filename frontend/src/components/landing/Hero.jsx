import { Link } from "react-router-dom";
import Container from "../layout/Container";
import Button from "../ui/Button";
import heroImage from "../../assets/hero-storefront.jpg";

const businessTypes = [
  "Retail Shops",
  "Wholesalers",
  "Pharmacies",
  "Service Businesses",
  "Multi-Branch Stores",
];

const previewMetrics = [
  { label: "Sales Tracking", value: "POS & Invoices", accent: "text-brand-700" },
  { label: "Stock Control", value: "Multi-Branch", accent: "text-emerald-700" },
  { label: "Bookkeeping", value: "Auto Journals", accent: "text-indigo-700" },
];

export default function Hero() {
  return (
    <section
      id="top"
      className="border-b border-slate-200/80 bg-linear-to-b from-brand-50 via-white to-white"
    >
      <Container className="py-14 sm:py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="text-center lg:col-span-7 lg:text-left">
            <span className="inline-flex items-center rounded-full bg-brand-100 px-3.5 py-1 text-xs font-semibold tracking-wide text-brand-700">
              All-in-One Business Management Platform
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              One platform for every store and growing business
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0 mx-auto">
              Bizora brings sales, purchases, inventory, customers, suppliers,
              expenses, and double-entry accounting together—so business owners
              replace disconnected spreadsheets and registers with reliable
              real-time insights.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Button as={Link} to="/register" className="sm:min-w-44">
                Register your business
              </Button>
              <Button as="a" href="#features" variant="outline">
                Explore features
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <span className="text-xs font-medium text-slate-500">
                Built for:
              </span>
              {businessTypes.map((type) => (
                <span
                  key={type}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <img
              src={heroImage}
              alt="Shop owner managing inventory and billing on Bizora"
              width="1200"
              height="750"
              fetchPriority="high"
              className="aspect-16/10 w-full rounded-2xl border border-slate-200 object-cover shadow-md"
            />
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/60">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Bizora Workspace
                  </p>
                  <p className="mt-0.5 text-base font-bold text-slate-900">
                    Business Control Center
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Offline-Ready
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                {previewMetrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <p className="text-[11px] font-medium text-slate-500">
                      {metric.label}
                    </p>
                    <p className={`mt-1 text-xs font-bold ${metric.accent}`}>
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2.5 rounded-xl bg-slate-900 p-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">
                  Every Entry Automated Once
                </p>
                <div className="space-y-2 text-xs text-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span>Sale / POS Invoice</span>
                    <span className="font-semibold text-emerald-400">
                      Updates Stock &amp; Ledger
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span>Supplier Purchase</span>
                    <span className="font-semibold text-brand-100">
                      Tracks Payables &amp; Batches
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Daily Expense</span>
                    <span className="font-semibold text-amber-300">
                      Posts Profit &amp; Loss
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
