import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '403 Unauthorized — Chez Yemma',
};

export default function UnauthorizedPage() {
  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0d0f1a',
        color: '#f0f4ff',
        textAlign: 'center',
        padding: '24px',
      }}
    >
      <p style={{ fontSize: 56, marginBottom: 16 }}>🚫</p>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
        Access Denied
      </h1>
      <p
        style={{
          fontSize: 15,
          color: 'rgba(240,244,255,0.55)',
          maxWidth: 360,
          lineHeight: 1.6,
          marginBottom: 32,
        }}
      >
        Your account does not have admin privileges. Contact a system
        administrator if you believe this is a mistake.
      </p>
      <Link
        href="/admin/login"
        style={{
          padding: '11px 24px',
          background: '#e05b1a',
          borderRadius: 10,
          color: '#fff',
          fontWeight: 600,
          fontSize: 14,
          textDecoration: 'none',
        }}
      >
        Back to Login
      </Link>
    </main>
  );
}
