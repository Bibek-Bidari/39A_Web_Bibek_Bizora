import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

const sections = [
  {
    number: "1",
    title: "Introduction",
    body: "Welcome to Bizora, an all-in-one web-based business management platform designed for retail shops, wholesalers, pharmacies, and service businesses. These Terms and Conditions govern your access to and use of the Bizora platform, including your business account, branch records, inventory workflows, and financial tools.",
  },
  {
    number: "2",
    title: "Acceptance of Terms",
    body: "By creating a Bizora account, signing in, or using any part of the platform, you confirm that you have read, understood, and agreed to be bound by these Terms and Conditions. If you are registering on behalf of a business or store, you represent that you have authority to bind that business to these terms.",
  },
  {
    number: "3",
    title: "Account Registration",
    body: "To use Bizora, you must register with accurate personal and business details, including your full name, business or store name, business type, valid email address, and phone number. Each email address may be registered to one active account at a time. You must accept these Terms and Conditions prior to submitting registration.",
  },
  {
    number: "4",
    title: "User Responsibilities",
    body: "You are responsible for all activities performed under your account and any staff or accountant accounts associated with your business. You agree to assign appropriate role permissions (Owner, Accountant, Staff) and ensure authorized team members follow applicable business and record-keeping policies.",
  },
  {
    number: "5",
    title: "Business Information",
    body: "You retain ownership of the business, branch, product, customer, supplier, and transaction data you enter into Bizora. By submitting business information, you grant Bizora permission to store, process, and display that data solely to provide and maintain platform functionality for your workspace.",
  },
  {
    number: "6",
    title: "Data Accuracy",
    body: "Bizora automates stock updates, customer balances, and accounting summaries based on the entries recorded by you and your staff. While Bizora is built to preserve transactional consistency, you are solely responsible for verifying the accuracy of opening stock, prices, tax/VAT rates, invoices, and financial figures.",
  },
  {
    number: "7",
    title: "Account Security",
    body: "You are responsible for choosing a strong password, keeping your login credentials confidential, and signing out on shared store terminals. If you suspect unauthorized access to your account or abnormal changes in your audit log, you must update your password immediately and notify support.",
  },
  {
    number: "8",
    title: "Acceptable Use",
    body: "You agree to use Bizora strictly for lawful business operations. You must not attempt to bypass authentication, probe or disrupt server infrastructure, inject malicious payloads, falsify tax or audit records, or interfere with other users' access to the platform.",
  },
  {
    number: "9",
    title: "Service Availability",
    body: "Bizora strives to deliver reliable access alongside offline-capable workflows where supported. However, uninterrupted availability cannot be guaranteed during scheduled maintenance, hosting outages, network disruptions, or force majeure events.",
  },
  {
    number: "10",
    title: "Limitation of Liability",
    body: "To the fullest extent permitted by applicable law, Bizora and its developers are not liable for indirect, incidental, or consequential damages—including lost profits, inventory discrepancies, or tax penalties—arising from inaccurate user inputs, misconfigured business settings, or service interruptions.",
  },
  {
    number: "11",
    title: "Account Suspension or Termination",
    body: "Bizora reserves the right to suspend or terminate accounts that violate these Terms and Conditions, engage in abusive or unlawful activity, or pose a security risk to the platform. You may also request closure of your business workspace by contacting support.",
  },
  {
    number: "12",
    title: "Changes to Terms",
    body: "We may update these Terms and Conditions as Bizora evolves to add features or meet regulatory needs. Updated terms will be published on this page with a revised effective date. Continued use of the platform after updates take effect constitutes acceptance of the revised terms.",
  },
  {
    number: "13",
    title: "Contact Information",
    body: "If you have questions about these Terms and Conditions or need assistance with your Bizora account, contact our support team at support@bizora.app (Kathmandu, Nepal).",
  },
];

export default function Terms() {
  return (
    <div className="bg-slate-50 py-12 sm:py-16">
      <Container className="max-w-4xl">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
          >
            &larr; Back to home
          </Link>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Effective Date: December 2026 &middot; Bizora Business Management
            Platform
          </p>
        </div>

        <Card className="space-y-6 p-6 sm:p-10">
          {sections.map((section) => (
            <section
              key={section.number}
              className="border-b border-slate-100 pb-6 last:border-b-0 last:pb-0"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {section.number}. {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                {section.body}
              </p>
            </section>
          ))}
        </Card>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row">
          <p className="text-sm text-slate-600">
            Ready to set up your store or business workspace on Bizora?
          </p>
          <div className="flex gap-3">
            <Button as={Link} to="/login" variant="outline">
              Log in
            </Button>
            <Button as={Link} to="/register">
              Create account
            </Button>
          </div>
        </div>
      </Container>
    </div>
  );
}
