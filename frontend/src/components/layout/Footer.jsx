import { Link } from "react-router-dom";
import Container from "./Container";

const year = new Date().getFullYear();

export default function Footer() {
  return (
    <footer
      id="contact"
      className="border-t border-slate-200 bg-slate-50 py-10 text-sm text-slate-600"
    >
      <Container className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="text-base font-bold text-slate-900">Bizora</p>
          <p className="mt-2 max-w-md leading-relaxed">
            All-in-one business management platform for retail shops,
            wholesalers, pharmacies, and service businesses. Manage sales,
            inventory, suppliers, credit, expenses, and accounting in one place.
          </p>
        </div>

        <div>
          <p className="font-semibold text-slate-900">Platform</p>
          <ul className="mt-3 space-y-2">
            <li>
              <a href="/#features" className="hover:text-brand-700">
                Features
              </a>
            </li>
            <li>
              <a href="/#how" className="hover:text-brand-700">
                How it works
              </a>
            </li>
            <li>
              <Link to="/login" className="hover:text-brand-700">
                Log in
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-brand-700">
                Register business
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-slate-900">Legal & Support</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/terms" className="hover:text-brand-700">
                Terms and Conditions
              </Link>
            </li>
            <li>
              <a
                href="mailto:support@bizora.app"
                className="hover:text-brand-700"
              >
                support@bizora.app
              </a>
            </li>
            <li className="text-slate-500">Kathmandu, Nepal</li>
          </ul>
        </div>
      </Container>

      <Container className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
        <p>Bizora — Manage Your Business. Simplify Your Work.</p>
        <p>&copy; {year} Bizora. All rights reserved.</p>
      </Container>
    </footer>
  );
}
