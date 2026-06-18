import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProfileById } from '@/lib/db/queries';
import { signOut } from './actions';
import './admin.css';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Double-check session — proxy handles most cases, but this provides
  // a safety net for server-rendered layout hydration.
  if (!user) {
    redirect('/admin/login');
  }

  const profile = await getProfileById(user.id);
  if (profile?.role !== 'admin') {
    redirect('/unauthorized');
  }

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-icon" aria-hidden="true">🍽</span>
          <span className="sidebar-title">Chez Yemma</span>
        </div>
        <p className="sidebar-label">Admin Panel</p>

        <nav className="sidebar-nav" aria-label="Admin navigation">
          <a href="/admin/dashboard" className="sidebar-link sidebar-link-active">
            <span aria-hidden="true">📊</span> Dashboard
          </a>
          <a href="/admin/users" className="sidebar-link">
            <span aria-hidden="true">👥</span> Users
          </a>
          <a href="/admin/chefs" className="sidebar-link">
            <span aria-hidden="true">👨‍🍳</span> Chefs
          </a>
          <a href="/admin/drivers" className="sidebar-link">
            <span aria-hidden="true">🛵</span> Drivers
          </a>
          <a href="/admin/orders" className="sidebar-link">
            <span aria-hidden="true">📦</span> Orders
          </a>
        </nav>

        {/* Sign out */}
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar" aria-hidden="true">
              {profile?.fullName?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="user-info">
              <p className="user-name">{profile?.fullName ?? 'Admin'}</p>
              <p className="user-email">{user.email}</p>
            </div>
          </div>
          <form action={signOut}>
            <button type="submit" className="btn-signout" id="signout-btn">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main content area */}
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
