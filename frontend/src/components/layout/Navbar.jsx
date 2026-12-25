import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Container from "./Container";
import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import { useAuth } from "../../hooks/useAuth";

const links = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how" },
  { label: "Contact", href: "/#contact" },
];

function BizoraMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-xs">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M5 4h7.5c2.9 0 4.8 1.5 4.8 3.9 0 1.6-.9 2.8-2.3 3.3 1.9.4 3 1.8 3 3.7 0 2.6-2.1 4.1-5.2 4.1H5V4Zm3.8 6h3.2c1.1 0 1.8-.5 1.8-1.4s-.7-1.4-1.8-1.4H8.8V10Zm0 5.8h3.6c1.2 0 2-.6 2-1.6s-.8-1.6-2-1.6H8.8v3.2Z" />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, isOwner, logout } = useAuth();
  const navigate = useNavigate();

  function closeMenu() {
    setOpen(false);
  }

  async function handleLogout() {
    await logout();
    closeMenu();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900"
        >
          <BizoraMark />
          <span>Bizora</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {!user &&
            links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-brand-700"
              >
                {link.label}
              </a>
            ))}
          <Link
            to="/terms"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-brand-700"
          >
            Terms
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link to="/profile" className="mr-1 flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
                <Avatar user={user} size="sm" />
                <span className="text-sm font-semibold text-slate-900">{user.name}</span>
              </Link>
              <Button as={Link} to="/dashboard" variant="ghost" className="px-3 text-sm">
                Dashboard
              </Button>
              <Button as={Link} to="/sales" variant="ghost" className="px-3 text-sm">
                POS
              </Button>
              <Button as={Link} to="/invoices" variant="ghost" className="px-3 text-sm">
                Invoices
              </Button>
              <Button as={Link} to="/purchases" variant="ghost" className="px-3 text-sm">
                Purchases
              </Button>
              <Button as={Link} to="/products" variant="ghost" className="px-3 text-sm">
                Products
              </Button>
              <Button as={Link} to="/inventory" variant="ghost" className="px-3 text-sm">
                Inventory
              </Button>
              {isOwner && (
                <Button as={Link} to="/team" variant="ghost" className="px-3 text-sm">
                  Team
                </Button>
              )}
              <Button variant="outline" onClick={handleLogout} className="px-4 text-sm">
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost">
                Log in
              </Button>
              <Button as={Link} to="/register">
                Get started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="min-h-11 rounded-lg px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 md:hidden"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
        >
          {open ? "Close" : "Menu"}
        </button>
      </Container>

      {open && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <Container className="flex flex-col gap-1 py-3">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="rounded-lg px-3 py-3 text-base text-slate-700 hover:bg-slate-100"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/terms"
              onClick={closeMenu}
              className="rounded-lg px-3 py-3 text-base text-slate-700 hover:bg-slate-100"
            >
              Terms and Conditions
            </Link>

            <div className="mt-2 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={closeMenu}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-slate-100"
                  >
                    <Avatar user={user} size="sm" />
                    <span className="text-sm text-slate-700">
                      {user.name} ({user.role})
                    </span>
                  </Link>
                  <Button
                    as={Link}
                    to="/dashboard"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Dashboard
                  </Button>
                  <Button
                    as={Link}
                    to="/sales"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Sales &amp; POS
                  </Button>
                  <Button
                    as={Link}
                    to="/invoices"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Invoices
                  </Button>
                  <Button
                    as={Link}
                    to="/purchases"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Purchases
                  </Button>
                  <Button
                    as={Link}
                    to="/products"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Products
                  </Button>
                  <Button
                    as={Link}
                    to="/inventory"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Inventory
                  </Button>
                  {isOwner && (
                    <Button
                      as={Link}
                      to="/team"
                      variant="outline"
                      onClick={closeMenu}
                    >
                      Team &amp; Roles
                    </Button>
                  )}
                  <Button onClick={handleLogout}>Log out</Button>
                </>
              ) : (
                <>
                  <Button
                    as={Link}
                    to="/login"
                    variant="outline"
                    onClick={closeMenu}
                  >
                    Log in
                  </Button>
                  <Button as={Link} to="/register" onClick={closeMenu}>
                    Get started
                  </Button>
                </>
              )}
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
