import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/auth";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCurrentUser()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const data = await loginUser(credentials);
    setUser(data.user);
  }

  async function register(details) {
    await registerUser(details);
  }

  async function logout() {
    await logoutUser();
    setUser(null);
  }

  const isOwner = user?.role === "owner";
  const isAccountant = user?.role === "accountant";
  const isStaff = user?.role === "staff";
  const canEditProducts = isOwner || isAccountant;
  const canDeleteProducts = isOwner;
  const canManageTeam = isOwner;
  const canManageSuppliers = isOwner || isAccountant;
  const canManageCustomers = isOwner || isAccountant;
  const canAccessAccounting = isOwner || isAccountant;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isOwner,
        isAccountant,
        isStaff,
        canEditProducts,
        canDeleteProducts,
        canManageTeam,
        canManageSuppliers,
        canManageCustomers,
        canAccessAccounting,
        updateUser: setUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
