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
    <div className="max-w-5xl space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
          Welcome back, {profile?.fullName?.split(' ')[0] ?? 'Admin'} 👋
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Here&apos;s what&apos;s happening on your platform today.
        </p>
      </header>
 
      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: '👥', label: 'Total Clients', value: '—' },
          { icon: '👨‍🍳', label: 'Active Chefs', value: '—' },
          { icon: '🛵', label: 'Active Drivers', value: '—' },
          { icon: '📦', label: 'Orders Today', value: '—' },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-4 p-5 bg-card border border-border rounded-xl shadow-sm hover:bg-accent/40 transition-colors">
            <span className="text-3xl shrink-0" aria-hidden="true">
              {stat.icon}
            </span>
            <div>
              <p className="text-2xl font-bold tracking-tight text-foreground leading-none">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1.5 font-medium">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
