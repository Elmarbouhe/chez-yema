import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { getProfileById } from '@/lib/db/queries';

export const metadata: Metadata = {
  title: 'Dashboard — Chez Yemma Admin',
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user ? await getProfileById(user.id) : null;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1 className="dashboard-title">
            Welcome back, {profile?.fullName?.split(' ')[0] ?? 'Admin'} 👋
          </h1>
          <p className="dashboard-subtitle">
            Here&apos;s what&apos;s happening on your platform today.
          </p>
        </div>
      </header>

      {/* Stats placeholder — to be wired up to real data later */}
      <div className="stats-grid">
        {[
          { icon: '👥', label: 'Total Clients', value: '—' },
          { icon: '👨‍🍳', label: 'Active Chefs', value: '—' },
          { icon: '🛵', label: 'Active Drivers', value: '—' },
          { icon: '📦', label: 'Orders Today', value: '—' },
        ].map((stat) => (
          <div key={stat.label} className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              {stat.icon}
            </span>
            <div>
              <p className="stat-value">{stat.value}</p>
              <p className="stat-label">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .dashboard { max-width: 1000px; }
        .dashboard-header { margin-bottom: 32px; }
        .dashboard-title {
          font-size: 26px; font-weight: 700;
          color: #f0f4ff; letter-spacing: -0.5px;
        }
        .dashboard-subtitle {
          font-size: 14px; color: rgba(240,244,255,0.55); margin-top: 6px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 16px;
        }
        .stat-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 14px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 14px;
          transition: background 0.15s;
        }
        .stat-card:hover { background: rgba(255,255,255,0.06); }
        .stat-icon { font-size: 28px; }
        .stat-value {
          font-size: 22px; font-weight: 700; color: #f0f4ff;
          letter-spacing: -0.5px;
        }
        .stat-label {
          font-size: 12px; color: rgba(240,244,255,0.45); margin-top: 2px;
        }
      `}</style>
    </div>
  );
}
