import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import { getBusinessOverview } from "../api/business";

const MODULE_LINKS = {
  inventory: { to: "/inventory", label: "Open Inventory" },
  purchases: { to: "/purchases", label: "Open Purchases" },
  suppliers: { to: "/suppliers", label: "Open Suppliers" },
  customers: { to: "/customers", label: "Open Customer Khata" },
  accounting: {
    to: "/accounting",
    label: "Open Expense & Accounting",
    roles: ["owner", "accountant"],
  },
  reports: { to: "/reports", label: "Preview Reports" },
};

export default function Dashboard() {
  const { user, isOwner, canAccessAccounting } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getBusinessOverview()
      .then((data) => setOverview(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, <strong className="text-slate-900">{user.name}</strong>{" "}
            &middot; Role:{" "}
            <span className="font-semibold capitalize text-slate-900">
              {user.role}
            </span>{" "}
            &middot; Created:{" "}
            <span className="font-medium text-slate-800">
              {new Date(user.created_at).toLocaleString()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs">
            <span>
              {overview?.business?.fiscal_year_start || "FY 2081/82 B.S."}
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-brand-700">
              {user.business_name || "Active Business"}
            </span>
          </div>
          {isOwner && (
            <Button as={Link} to="/team" className="text-sm">
              Manage Users
            </Button>
          )}
        </div>
      </div>

      <Alert>{error}</Alert>

      {loading ? (
        <p className="text-sm text-slate-600">
          Loading your business workspace...
        </p>
      ) : (
        overview && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Business Profile
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {overview.business.business_name}
                </p>
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  {overview.business.business_type} &middot;{" "}
                  {overview.business.tax_mode === "vat"
                    ? "VAT Registered (13%)"
                    : "PAN Registered"}
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Branches
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {overview.branches.length}{" "}
                  {overview.branches.length === 1 ? "Branch" : "Branches"}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Primary: {overview.branches[0]?.name || "Main Branch"} (
                  {overview.branches[0]?.location || "Head Office"})
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Products &amp; Stock
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {overview.productSummary?.total_products ?? 0} Products
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {overview.productSummary?.total_units ?? 0} units &middot;{" "}
                  <span
                    className={
                      (overview.productSummary?.low_stock_count ?? 0) > 0
                        ? "font-semibold text-amber-600"
                        : "text-emerald-700"
                    }
                  >
                    {overview.productSummary?.low_stock_count ?? 0} low stock
                  </span>
                </p>
              </Card>

              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Team &amp; Role
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {overview.teamCount}{" "}
                  {overview.teamCount === 1 ? "Active User" : "Active Users"}
                </p>
                <p className="mt-1 text-xs capitalize text-slate-600">
                  Signed in as {user.role} &middot; {overview.business.business_phone}
                </p>
              </Card>
            </div>

            {overview.productSummary && (
              <Card className="flex flex-col gap-4 border-brand-100 bg-brand-50/40 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Live Inventory Snapshot
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    Stock Cost Value: Rs.{" "}
                    {Number(
                      overview.productSummary.inventory_value ?? 0,
                    ).toLocaleString()}
                  </p>
                  <p className="text-sm text-slate-600">
                    {overview.productSummary.low_stock_count} low-stock{" "}
                    {overview.productSummary.low_stock_count === 1
                      ? "item"
                      : "items"}{" "}
                    requiring attention
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button as={Link} to="/products">
                    Manage Products
                  </Button>
                  <Button as={Link} to="/suppliers" variant="outline">
                    Suppliers
                  </Button>
                  <Button as={Link} to="/customers" variant="outline">
                    Customer Khata
                  </Button>
                  {canAccessAccounting && (
                    <Button as={Link} to="/accounting" variant="outline">
                      Accounting
                    </Button>
                  )}
                  <Button as={Link} to="/business" variant="outline">
                    Business Profile
                  </Button>
                  {isOwner && (
                    <Button as={Link} to="/team" variant="ghost">
                      Manage Team
                    </Button>
                  )}
                </div>
              </Card>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Business Management Modules
                      </h2>
                      <p className="text-xs text-slate-500">
                        Core Bizora modules configured for{" "}
                        {overview.business.business_type} operations.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {overview.modules.map((mod) => {
                      const action = MODULE_LINKS[mod.key];
                      const canOpen =
                        action &&
                        (!action.roles || action.roles.includes(user?.role));
                      return (
                        <div
                          key={mod.key}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                        >
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {mod.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                              {mod.description}
                            </p>
                          </div>
                          {canOpen && (
                            <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                              <Link
                                to={action.to}
                                className="text-xs font-semibold text-brand-700 hover:underline"
                              >
                                {action.label} &rarr;
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-4">
                <Card>
                  <h2 className="text-lg font-bold text-slate-900">
                    Workspace &amp; Tax Setup
                  </h2>
                  <p className="text-xs text-slate-500">
                    Persisted onboarding settings for this business
                  </p>

                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <dt className="text-xs text-slate-500">PAN / VAT No.</dt>
                      <dd className="font-semibold text-slate-900">
                        {overview.business.vat_number || "Not set"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <dt className="text-xs text-slate-500">Invoice Prefix</dt>
                      <dd className="font-mono text-xs font-semibold text-slate-900">
                        {overview.business.invoice_prefix || "INV-2081/82-"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <dt className="text-xs text-slate-500">Currency</dt>
                      <dd className="font-semibold text-slate-900">
                        {overview.business.currency || "NPR"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <dt className="text-xs text-slate-500">Calendar Mode</dt>
                      <dd className="text-xs font-semibold text-slate-900">
                        {overview.business.calendar_mode || "B.S. + A.D."}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-xs text-slate-500">POS Register</dt>
                      <dd className="text-xs font-semibold text-slate-900">
                        {overview.business.pos_register_label || "Register #01"}
                      </dd>
                    </div>
                  </dl>
                </Card>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
