import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

function getInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "BZ"
  );
}

export default function PortalLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isOwner, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const navItems = [
    { label: "Dashboard", to: "/dashboard", end: true },
    ...(isOwner ? [{ label: "User Management", to: "/team" }] : []),
    { label: "Product Management", to: "/products" },
    { label: "Financial Reports", to: "/reports" },
    { label: "Business / Branches", to: "/business" },
  ];

  const upcomingModules = [
    "Sales & POS",
    "Invoices",
    "Purchase Management",
    "Supplier Management",
    "Customer Khata",
    "Expense & Accounting",
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-portal-900 text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-extrabold text-white">
              B
            </span>
            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                BIZORA
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {user?.role || "business"} portal
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            Close
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-600 text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <span>{item.label}</span>
            </NavLink>
          ))}

          <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Modules
          </p>
          {upcomingModules.map((label) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-500"
            >
              <span>{label}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                Soon
              </span>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {getInitials(user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {user?.name}
                </p>
                <p className="truncate text-xs capitalize text-slate-400">
                  {user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              Menu
            </button>
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 sm:flex">
              <span>Business:</span>
              <span className="font-semibold text-slate-800">
                {user?.business_name || "Bizora Store"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 md:flex">
              {["owner", "accountant", "staff"].map((roleKey) => (
                <span
                  key={roleKey}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${
                    user?.role === roleKey
                      ? "bg-brand-600 text-white"
                      : "text-slate-500"
                  }`}
                >
                  {roleKey}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                {getInitials(user?.name)}
              </span>
              <div className="hidden text-right sm:block">
                <p className="text-xs font-bold text-slate-900">{user?.name}</p>
                <p className="text-[11px] capitalize text-slate-500">
                  {user?.role} &middot; {user?.branch_name || "Main Branch"}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
