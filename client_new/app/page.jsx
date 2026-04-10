import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";

export const metadata = {
  title: "Home | Secure Auth Lab",
  description: "A professional authentication demo with complete user access flows.",
};

export default function Home() {
  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="auth-home">
        <section className="auth-home-hero">
          <p className="auth-home-kicker">Authentication Playground</p>
          <h1>Simple, professional auth testing setup</h1>
          <p>
            This project is now focused on core authentication: register, login, email verification,
            password reset, protected routes, and role-based access.
          </p>
          <div className="auth-home-actions">
            <Link href="/register" className="auth-home-btn auth-home-btn-primary">Create Account</Link>
            <Link href="/login" className="auth-home-btn auth-home-btn-secondary">Login</Link>
            <Link href="/documentation" className="auth-home-btn auth-home-btn-ghost">Read Guide</Link>
          </div>
        </section>

        <section className="auth-home-grid" aria-label="Authentication feature overview">
          <article className="auth-home-card">
            <h3>Email Verification</h3>
            <p>Register a user and verify email ownership before allowing access.</p>
          </article>
          <article className="auth-home-card">
            <h3>Password Reset</h3>
            <p>Use OTP-based recovery flow and set a fresh password securely.</p>
          </article>
          <article className="auth-home-card">
            <h3>Protected Routes</h3>
            <p>Test route guards, session checks, and permission-aware navigation.</p>
          </article>
        </section>
      </main>
      <Footer />
    </div>
  );
}
