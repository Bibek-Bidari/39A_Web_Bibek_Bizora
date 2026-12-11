import { useEffect, useState } from "react";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import { useAuth } from "../hooks/useAuth";
import { getBusinessOverview } from "../api/business";

export default function Dashboard() {
  const { user } = useAuth();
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">
            Bizora Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Role: <span className="font-semibold capitalize">{user.role}</span>{" "}
            &middot; Member since{" "}
            {new Date(user.created_at).toLocaleDateString()}
          </p>
        </div>

        {user.business_name && (
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3">
            <p className="text-xs font-medium text-brand-700">Active Business</p>
            <p className="text-base font-bold text-slate-900">
              {user.business_name}
            </p>
            <p className="text-xs text-slate-600">
              {user.business_type} &middot; {user.branch_name || "Main Branch"}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <Alert>{error}</Alert>
      </div>

      {loading ? (
        <p className="mt-6 text-slate-600">Loading your business workspace...</p>
      ) : (
        overview && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <Card>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Business Profile
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {overview.business.business_name}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Category: {overview.business.business_type}
                </p>
              </Card>

              <Card>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Branches
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {overview.branches.length}{" "}
                  {overview.branches.length === 1 ? "Branch" : "Branches"}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Primary: {overview.branches[0]?.name || "Main Branch"}
                </p>
              </Card>

              <Card>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Team &amp; Contact
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {overview.teamCount}{" "}
                  {overview.teamCount === 1 ? "User" : "Users"}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Phone: {overview.business.business_phone}
                </p>
              </Card>
            </div>

            <h2 className="mt-10 text-xl font-bold text-slate-900">
              Business Management Modules
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Core Bizora modules configured for{" "}
              <span className="font-medium text-slate-800">
                {overview.business.business_type}
              </span>{" "}
              operations.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.modules.map((mod) => (
                <Card key={mod.key} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {mod.title}
                      </h3>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {mod.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {mod.description}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )
      )}
    </Container>
  );
}
