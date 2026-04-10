'use client';

import Link from "next/link";
const Hero = () => {
  return (
    <section className="auth-home">
      <div className="auth-home-hero">
        <p className="auth-home-kicker">Authentication Demo</p>
        <h1>Modern auth flow playground</h1>
        <p>
          A focused project for testing registration, login, verification, recovery,
          and protected routes with clear UX.
        </p>
        <div className="auth-home-actions">
          <Link href="/register" className="auth-home-btn auth-home-btn-primary">Create Account</Link>
          <Link href="/login" className="auth-home-btn auth-home-btn-secondary">Login</Link>
          <Link href="/upload" className="auth-home-btn auth-home-btn-ghost">Open Playground</Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
