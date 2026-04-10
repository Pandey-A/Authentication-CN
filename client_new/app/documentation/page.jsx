'use client';

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function Documentation() {
  return (
    <div className="page-wrapper doc-simple-root">
      <Navbar />

      <main className="doc-simple-main">
        <header className="doc-simple-header">
          <p className="auth-home-kicker">Project Guide</p>
          <h1>Authentication Demo Documentation</h1>
          <p>
            This project is intentionally simplified to demonstrate practical authentication workflows.
          </p>
        </header>

        <section className="doc-simple-grid">
          <article className="doc-simple-card">
            <h3>1. Register</h3>
            <p>Create an account with username, email, and password.</p>
            <p>The backend stores profile data and issues a verification token.</p>
          </article>

          <article className="doc-simple-card">
            <h3>2. Verify Email</h3>
            <p>Open the verification link sent to the email address.</p>
            <p>Verified users can continue to login safely.</p>
          </article>

          <article className="doc-simple-card">
            <h3>3. Login and Session</h3>
            <p>Authenticate with email and password.</p>
            <p>Session and user role data are exposed via auth context.</p>
          </article>

          <article className="doc-simple-card">
            <h3>4. Forgot Password</h3>
            <p>Request OTP, verify OTP, and set a new password.</p>
            <p>This demonstrates account recovery best practices.</p>
          </article>

          <article className="doc-simple-card">
            <h3>5. Protected Routes</h3>
            <p>Use route guards to protect pages from unauthenticated access.</p>
            <p>Role checks can route admins and users differently.</p>
          </article>

          <article className="doc-simple-card">
            <h3>6. Playground</h3>
            <p>Use the Playground page to inspect user identity and test session refresh.</p>
            <p>Useful for QA, demos, and integration checks.</p>
          </article>
        </section>
      </main>

      <Footer />
    </div>
  );
}
