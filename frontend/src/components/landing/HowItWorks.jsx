import Container from "../layout/Container";
import Card from "../ui/Card";

const steps = [
  {
    step: "01",
    title: "You Record",
    subtitle: "Capture daily operations in one place",
    points: [
      "Sales & billing via POS or barcode scan",
      "Supplier purchases and stock receipts",
      "Operating expenses like rent, utilities, and salaries",
      "Customer payments in cash, credit (khata), or digital wallets",
    ],
  },
  {
    step: "02",
    title: "Bizora Automates",
    subtitle: "Every entry is entered once and synced everywhere",
    points: [
      "Updates stock levels per branch and batch automatically",
      "Refreshes customer receivables and supplier payables",
      "Posts balanced double-entry accounting journal entries",
      "Logs sensitive actions in a secure audit trail",
    ],
  },
  {
    step: "03",
    title: "You Get",
    subtitle: "Clear financial answers whenever you need them",
    points: [
      "VAT-ready printable invoices for every sale",
      "Profit & loss, balance sheet, and cash flow reports",
      "Smart low-stock, expiry, and overdue credit alerts",
      "Demand forecasts and reorder recommendations",
    ],
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how"
      className="scroll-mt-16 border-y border-slate-200/80 bg-slate-50 py-16 sm:py-20"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">
            How Bizora Works
          </p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            Record once. Automate the rest.
          </h2>
          <p className="mt-3 text-slate-600">
            Bizora answers the three questions every business owner asks: what
            is my real profit, which items will run out next, and which
            customers owe me money?
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {steps.map((item) => (
            <Card key={item.step} className="flex flex-col">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-bold tracking-wider text-white">
                  STEP {item.step}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1 text-sm font-medium text-brand-700">
                {item.subtitle}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                {item.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </Container>
    </section>
  );
}
