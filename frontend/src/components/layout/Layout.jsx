import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import PortalLayout from "./PortalLayout";
import { useAuth } from "../../hooks/useAuth";

const PUBLIC_PATHS = new Set([
  "/",
  "/terms",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

export default function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user && !PUBLIC_PATHS.has(pathname)) {
    return <PortalLayout />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
