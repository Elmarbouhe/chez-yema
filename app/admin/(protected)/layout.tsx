import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getProfileById, getUserActiveRoles } from '@/lib/db/queries';
import { signOut } from './actions';
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarHeader, 
  SidebarContent, 
  SidebarFooter, 
  SidebarInset, 
  SidebarTrigger 
} from '@/components/ui/sidebar';
import { SidebarNavLinks } from '@/components/ui/sidebar-nav-links';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Button } from '@/components/ui/button';
import { LogOut, Utensils } from 'lucide-react';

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

  const activeRoles = await getUserActiveRoles(user.id);
  if (!activeRoles.includes('admin')) {
    redirect('/unauthorized');
  }

  const profile = await getProfileById(user.id);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="flex flex-row items-center gap-2.5 px-4 py-3 h-[60px] group-data-[state=collapsed]:justify-center group-data-[state=collapsed]:px-0">
          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
            <Utensils className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1 group-data-[state=collapsed]:hidden">
            <span className="font-bold text-sm leading-none tracking-tight block">Chez Yemma</span>
            <span className="text-[9px] font-bold text-primary uppercase tracking-wider block mt-0.5">Admin Panel</span>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarNavLinks />
        </SidebarContent>

        <SidebarFooter className="border-t p-3 space-y-3 group-data-[state=collapsed]:p-2">
          {/* User profile section */}
          <div className="flex items-center gap-3 px-1 min-w-0">
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0 border border-primary/20">
              {profile?.fullName?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="min-w-0 flex-1 group-data-[state=collapsed]:hidden">
              <p className="text-xs font-semibold truncate leading-tight">{profile?.fullName ?? 'Admin'}</p>
              <p className="text-[10px] text-muted-foreground truncate leading-none mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <form action={signOut} className="w-full">
              <Button 
                type="submit" 
                variant="outline" 
                className="w-full h-9 text-xs px-3 justify-start gap-2.5 border-border text-muted-foreground hover:text-foreground group-data-[state=collapsed]:justify-center group-data-[state=collapsed]:px-0" 
                id="signout-btn"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="group-data-[state=collapsed]:hidden">Sign out</span>
              </Button>
            </form>
            <div className="flex items-center justify-between group-data-[state=collapsed]:justify-center group-data-[state=collapsed]:px-0">
              <span className="text-xs text-muted-foreground font-medium group-data-[state=collapsed]:hidden">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        {/* Top Navbar with Sidebar Trigger */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 md:px-6 mb-6">
          <SidebarTrigger />
          <div className="h-4 w-px bg-border mx-2" />
          <div className="flex-1">
            {/* Header path indicator or page label */}
          </div>
        </header>
        <div className="flex-1 px-4 md:px-6 pb-10">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}


