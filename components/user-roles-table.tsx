'use client';

import { useTransition } from 'react';
import { suspendRoleAction, reactivateRoleAction } from '../app/admin/(protected)/users/actions';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface UserRole {
  id: number;
  userId: string;
  role: string;
  status: string;
}

interface UserWithRoles {
  profile: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    phone: string | null;
    city: string | null;
  };
  roles: UserRole[];
}

interface UserRolesTableProps {
  initialUsers: UserWithRoles[];
}

export function UserRolesTable({ initialUsers }: UserRolesTableProps) {
  const [isPending, startTransition] = useTransition();

  const handleSuspend = async (userRoleId: number) => {
    if (!confirm("Are you sure you want to suspend this role? The user will immediately lose access to this role's features.")) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append('userRoleId', String(userRoleId));
      const res = await suspendRoleAction(formData);
      if (res?.error) {
        alert(`Error: ${res.error}`);
      }
    });
  };

  const handleReactivate = async (userRoleId: number) => {
    if (!confirm('Are you sure you want to reactivate this role?')) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append('userRoleId', String(userRoleId));
      const res = await reactivateRoleAction(formData);
      if (res?.error) {
        alert(`Error: ${res.error}`);
      }
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 uppercase text-[10px] tracking-wide font-bold">
            active
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20 uppercase text-[10px] tracking-wide font-bold">
            pending
          </Badge>
        );
      case 'suspended':
        return (
          <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 uppercase text-[10px] tracking-wide font-bold">
            suspended
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="uppercase text-[10px] tracking-wide font-bold">
            {status}
          </Badge>
        );
    }
  };

  const renderRoleCell = (userRoles: UserRole[], roleName: 'cuisto' | 'driver') => {
    const roleRecord = userRoles.find((r) => r.role === roleName);

    if (!roleRecord) {
      return <span className="text-muted-foreground/50 text-sm">—</span>;
    }

    const { status, id } = roleRecord;

    return (
      <div className="flex items-center justify-between gap-4">
        {getStatusBadge(status)}
        <div className="flex gap-2">
          {status === 'active' && (
            <Button
              onClick={() => handleSuspend(id)}
              disabled={isPending}
              variant="destructive"
              size="sm"
              className="h-7 text-xs font-semibold px-2.5"
            >
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Suspend'}
            </Button>
          )}
          {status === 'suspended' && (
            <Button
              onClick={() => handleReactivate(id)}
              disabled={isPending}
              variant="outline"
              size="sm"
              className="h-7 text-xs font-semibold px-2.5 border-green-500/30 text-green-500 hover:bg-green-500/10 hover:text-green-500"
            >
              {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Reactivate'}
            </Button>
          )}
        </div>
      </div>
    );
  };

  if (initialUsers.length === 0) {
    return (
      <div className="rounded-xl border bg-card text-card-foreground shadow p-12 text-center mt-6">
        <p className="text-lg font-semibold mb-1.5">No Users Found</p>
        <p className="text-sm text-muted-foreground">There are no user profiles registered in the system.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow overflow-hidden mt-6">
      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">User Details</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Client (Base)</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Cuisto (Chef)</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Driver</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {initialUsers.map((item) => (
            <TableRow key={item.profile.id} className="hover:bg-muted/10 border-b last:border-0">
              <TableCell className="py-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                    {item.profile.fullName?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-foreground truncate">{item.profile.fullName ?? 'Unnamed User'}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                      <span className="font-mono">ID: {item.profile.id.slice(0, 8)}...</span>
                      {item.profile.phone && (
                        <>
                          <span>•</span>
                          <span>{item.profile.phone}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="py-4">
                {getStatusBadge('active')}
              </TableCell>
              <TableCell className="py-4">{renderRoleCell(item.roles, 'cuisto')}</TableCell>
              <TableCell className="py-4">{renderRoleCell(item.roles, 'driver')}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
