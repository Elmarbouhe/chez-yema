'use client';

import { useTransition } from 'react';
import { approveApplicationAction, rejectApplicationAction } from '../app/admin/(protected)/verification/actions';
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
import { Loader2, FileText, CheckCircle2 } from 'lucide-react';

interface PendingApplication {
  id: number;
  userId: string;
  role: string;
  status: string;
  documents: any;
  appliedAt: Date | string;
  profile: {
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

interface VerificationTableProps {
  initialApplications: PendingApplication[];
}

export function VerificationTable({ initialApplications }: VerificationTableProps) {
  const [isPending, startTransition] = useTransition();

  const handleApprove = async (id: number) => {
    if (!confirm('Are you sure you want to approve this application?')) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append('userRoleId', String(id));
      const res = await approveApplicationAction(formData);
      if (res?.error) {
        alert(`Error: ${res.error}`);
      }
    });
  };

  const handleReject = async (id: number) => {
    const reason = prompt('Please enter a rejection reason:');
    if (reason === null) return; // User cancelled
    if (reason.trim() === '') {
      alert('A rejection reason is required.');
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append('userRoleId', String(id));
      formData.append('reason', reason.trim());
      const res = await rejectApplicationAction(formData);
      if (res?.error) {
        alert(`Error: ${res.error}`);
      }
    });
  };

  if (initialApplications.length === 0) {
    return (
      <div className="rounded-xl border bg-card text-card-foreground shadow p-12 text-center mt-6 flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mb-4 border border-green-500/20">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <p className="text-lg font-semibold mb-1">All Caught Up!</p>
        <p className="text-sm text-muted-foreground">There are no pending role applications to verify.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow overflow-hidden mt-6">
      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">User</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Role</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Documents</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">Applied At</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4 text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {initialApplications.map((app) => (
            <TableRow key={app.id} className="hover:bg-muted/10 border-b last:border-0">
              <TableCell className="py-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                    {app.profile?.fullName?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-foreground truncate">{app.profile?.fullName ?? 'Unnamed User'}</div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5 truncate">{app.userId}</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="py-4">
                {app.role === 'cuisto' ? (
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase text-[10px] tracking-wide font-bold">
                    cuisto
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20 uppercase text-[10px] tracking-wide font-bold">
                    driver
                  </Badge>
                )}
              </TableCell>
              <TableCell className="py-4">
                <div className="flex flex-col gap-1.5">
                  {app.documents?.identity_url && (
                    <a
                      href={app.documents.identity_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Identity Doc</span>
                    </a>
                  )}
                  {app.documents?.certification_url && (
                    <a
                      href={app.documents.certification_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Certification</span>
                    </a>
                  )}
                  {app.documents?.license_url && (
                    <a
                      href={app.documents.license_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Driver License</span>
                    </a>
                  )}
                </div>
              </TableCell>
              <TableCell className="py-4 text-sm text-muted-foreground">
                {new Date(app.appliedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </TableCell>
              <TableCell className="py-4 text-right">
                <div className="flex gap-2 justify-end">
                  <Button
                    onClick={() => handleApprove(app.id)}
                    disabled={isPending}
                    variant="outline"
                    className="h-8 text-xs font-semibold px-3 bg-green-500/10 hover:bg-green-500 text-green-500 hover:text-white border-green-500/20"
                  >
                    {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Approve'}
                  </Button>
                  <Button
                    onClick={() => handleReject(app.id)}
                    disabled={isPending}
                    variant="destructive"
                    className="h-8 text-xs font-semibold px-3"
                  >
                    {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Reject'}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
