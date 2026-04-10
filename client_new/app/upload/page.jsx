'use client';

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function AuthPlaygroundPage() {
  const { user, checkAuth, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const handleRefreshSession = async () => {
    setChecking(true);
    try {
      const result = await checkAuth();
      if (result?.success) {
        toast.success("Session is valid.");
      } else {
        toast.error("Session is not valid.");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <RequireAuth allowedRoles={["user", "admin"]}>
      <div className="page-wrapper auth-playground-root">
        <Navbar />

        <main className="auth-playground-main">
          <section className="auth-playground-hero">
            <p className="auth-home-kicker">Protected Area</p>
            <h1>Authentication Playground</h1>
            <p>
              Use this page to verify authenticated behavior, role handling, and session lifecycle.
            </p>
          </section>

          <section className="auth-playground-grid">
            <article className="auth-playground-card">
              <h3>Session Snapshot</h3>
              <ul>
                <li><strong>User ID:</strong> {user?.id || "N/A"}</li>
                <li><strong>Name:</strong> {user?.userName || "N/A"}</li>
                <li><strong>Email:</strong> {user?.email || "N/A"}</li>
                <li><strong>Role:</strong> {user?.role || "N/A"}</li>
                <li><strong>Email Verified:</strong> {user?.isEmailVerified ? "Yes" : "No"}</li>
              </ul>
            </article>

            <article className="auth-playground-card">
              <h3>Actions</h3>
              <div className="auth-playground-actions">
                <button onClick={handleRefreshSession} disabled={checking}>
                  {checking ? "Checking session..." : "Refresh Session"}
                </button>
                <button onClick={logout} className="secondary">Logout</button>
              </div>
              <p className="auth-playground-note">
                Tip: Open DevTools Network tab to inspect auth requests and responses.
              </p>
            </article>
          </section>
        </main>

        <Footer />
        <ToastContainer position="top-right" autoClose={2500} />
      </div>
    </RequireAuth>
  );
}
