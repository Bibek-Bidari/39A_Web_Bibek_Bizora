import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { getBusinessOverview } from "../api/business";
import { useAuth } from "../hooks/useAuth";

export default function BusinessProfile() {
  const { isOwner } = useAuth();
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
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Workspace Configuration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Business &amp; Branches
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your registered business details, branch locations, and team
            count.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button as={Link} to="/products" variant="outline">
            View Inventory
          </Button>
          {isOwner && (
            <Button as={Link} to="/team">
              Manage Team
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <Alert>{error}</Alert>
      </div>

      {loading ? (
        <p className="mt-6 text-slate-600">Loading business profile...</p>
      ) : (
        overview && (
          <div className="mt-6 space-y-6">
            <Card>
              <h2 className="text-lg font-bold text-slate-900">
                Registered Business Details
              </h2>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    Business Name
                  </dt>
                  <dd className="mt-1 text-base font-bold text-slate-900">
                    {overview.business.business_name}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    Business Category
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {overview.business.business_type}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    Contact Phone
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {overview.business.business_phone}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    VAT / PAN Number
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {overview.business.vat_number || "Not configured"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    Active Team Accounts
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {overview.teamCount}{" "}
                    {overview.teamCount === 1 ? "Member" : "Members"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-medium text-slate-500">
                    Registered On
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-slate-900">
                    {new Date(
                      overview.business.business_created_at,
                    ).toLocaleDateString()}
                  </dd>
                </div>
              </dl>
            </Card>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Branches ({overview.branches.length})
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {overview.branches.map((branch) => (
                  <Card key={branch.id}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {branch.name}
                      </h3>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Active
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      Location: {branch.location}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Created {new Date(branch.created_at).toLocaleDateString()}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </Container>
  );
}
