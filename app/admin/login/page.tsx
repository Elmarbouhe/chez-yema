import type { Metadata } from 'next';
import LoginForm from './LoginForm';
import './login.css';

export const metadata: Metadata = {
  title: 'Admin Sign In — Chez Yemma',
  description: 'Secure admin portal for Chez Yemma management.',
};

export default function LoginPage() {
  return (
    <main className="login-page">
      {/* Background decorative elements */}
      <div className="login-bg">
        <div className="bg-blob bg-blob-1" aria-hidden="true" />
        <div className="bg-blob bg-blob-2" aria-hidden="true" />
        <div className="bg-grid" aria-hidden="true" />
      </div>

      <div className="login-card">
        {/* Logo / Brand */}
        <div className="login-brand">
          <div className="brand-icon" aria-hidden="true">🍽</div>
          <h1 className="brand-name">Chez Yemma</h1>
          <p className="brand-subtitle">Admin Portal</p>
        </div>

        <div className="login-divider" />

        {/* Heading */}
        <div className="login-header">
          <h2 className="login-title">Welcome back</h2>
          <p className="login-description">
            Sign in to manage your platform.
          </p>
        </div>

        {/* Form */}
        <LoginForm />

        {/* Footer note */}
        <p className="login-footer-note">
          This portal is restricted to administrators only.
        </p>
      </div>
    </main>
  );
}
