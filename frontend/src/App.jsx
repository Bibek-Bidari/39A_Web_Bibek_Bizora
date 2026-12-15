import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { api } from "./api/client";
import Layout from "./components/layout/Layout";
import GuestRoute from "./routes/GuestRoute";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Terms from "./pages/Terms";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Team from "./pages/Team";
import BusinessProfile from "./pages/BusinessProfile";
import Reports from "./pages/Reports";
import NotFound from "./pages/NotFound";

export default function App() {
  useEffect(() => {
    api("/health").catch(console.error);
  }, []);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/terms" element={<Terms />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/business" element={<BusinessProfile />} />
          <Route path="/reports" element={<Reports />} />
          <Route element={<RoleRoute roles={["owner"]} />}>
            <Route path="/team" element={<Team />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
