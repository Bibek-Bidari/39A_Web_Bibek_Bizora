import Container from "../layout/Container";
import FeatureCard from "./FeatureCard";

const features = [
  {
    title: "Sales & Offline POS",
    description:
      "Bill customers quickly with barcode scanning, VAT invoices, and local sync when the internet is slow.",
  },
  {
    title: "Multi-Branch Inventory",
    description:
      "Track stock across branches with batch records, low-stock alerts, expiry priority, and branch transfers.",
  },
  {
    title: "Purchases & Suppliers",
    description:
      "Record purchase bills, received goods, and supplier balances so vendor payments stay up to date.",
  },
  {
    title: "Customers & Credit Khata",
    description:
      "Keep customer profiles, credit limits, due dates, and payment history across cash and digital wallets.",
  },
  {
    title: "Automated Accounting",
    description:
      "Sales, purchases, payments, and daily expenses update your accounts without manual double entry.",
  },
  {
    title: "Reports & Reorder Alerts",
    description:
      "Check profit and loss, VAT summaries, and stock reorder alerts from your recent sales history.",
  },
  {
    title: "Business Setup",
    description:
      "Pick your store category (retail, wholesale, pharmacy, or service) and configure branches and tax settings.",
  },
  {
    title: "Role Permissions",
    description:
      "Separate Owner, Accountant, and Staff access so each team member only sees what they need.",
  },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-16 py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-lg font-bold uppercase tracking-wider text-black sm:text-xl">
            Features
          </p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            What Bizora helps you manage
          </h2>
          <p className="mt-3 text-slate-600">
            Built for small and medium businesses to handle daily billing,
            stock, and basic accounts in one place.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <FeatureCard
              key={feature.title}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
