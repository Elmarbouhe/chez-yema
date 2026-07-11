'use client';

import { useTransition, useState, useEffect } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { approveApplicationAction, rejectApplicationAction } from '../app/admin/(protected)/verification/actions';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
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
import { Input } from '@/components/ui/input';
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
    email: string | null;
    avatarUrl: string | null;
    city: string | null;
  } | null;
}

interface VerificationTableProps {
  initialApplications: {
    data: PendingApplication[];
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
  };
}

const MOROCCAN_CITIES = [
  'Marrakech',
  'Casablanca',
  'Rabat',
  'Fes',
  'Tangier',
  'Agadir',
  'Meknes',
  'Oujda',
  'Kenitra',
  'Tetouan',
  'Safi',
  'Mohammedia',
  'Khouribga',
  'El Jadida',
  'Beni Mellal',
  'Nador',
  'Taza',
  'Settat',
  'Larache',
];

export function VerificationTable({ initialApplications }: VerificationTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || '');

  // Synchronize state with URL changes (e.g. back button / searchParams updates)
  useEffect(() => {
    setSelectedCity(searchParams.get('city') || '');
  }, [searchParams]);

  // Debounce search input (Name & Email)
  useEffect(() => {
    const currentSearch = searchParams.get('search') || '';
    if (searchTerm === currentSearch) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (searchTerm) {
        params.set('search', searchTerm);
      } else {
        params.delete('search');
      }
      params.set('page', '1'); // Reset to page 1 on search
      router.push(`${pathname}?${params.toString()}`);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, pathname, router, searchParams]);

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    const params = new URLSearchParams(searchParams.toString());
    if (city) {
      params.set('city', city);
    } else {
      params.delete('city');
    }
    params.set('page', '1'); // Reset to page 1 on city filter
    router.push(`${pathname}?${params.toString()}`);
  };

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
    if (reason === null) return;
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

  const columns: ColumnDef<PendingApplication>[] = [
    {
      accessorKey: 'user',
      header: 'User',
      cell: ({ row }) => {
        const app = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
              {app.profile?.fullName?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm text-foreground truncate">{app.profile?.fullName ?? 'Unnamed User'}</div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">{app.profile?.email ?? app.userId}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => {
        const role = row.original.role;
        return role === 'cuisto' ? (
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase text-[10px] tracking-wide font-bold">
            cuisto
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20 uppercase text-[10px] tracking-wide font-bold">
            driver
          </Badge>
        );
      },
    },
    {
      accessorKey: 'city',
      header: 'City',
      cell: ({ row }) => {
        return <span className="text-sm font-medium">{row.original.profile?.city ?? '-'}</span>;
      },
    },
    {
      accessorKey: 'documents',
      header: 'Documents',
      cell: ({ row }) => {
        const docs = row.original.documents;
        return (
          <div className="flex flex-col gap-1.5">
            {docs?.identity_url && (
              <a href={docs.identity_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline">
                <FileText className="h-3.5 w-3.5" /><span>Identity Doc</span>
              </a>
            )}
            {docs?.certification_url && (
              <a href={docs.certification_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline">
                <FileText className="h-3.5 w-3.5" /><span>Certification</span>
              </a>
            )}
            {docs?.license_url && (
              <a href={docs.license_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline">
                <FileText className="h-3.5 w-3.5" /><span>Driver License</span>
              </a>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'appliedAt',
      header: 'Applied At',
      cell: ({ row }) => {
        return (
          <span className="text-sm text-muted-foreground">
            {new Date(row.original.appliedAt).toLocaleDateString(undefined, {
              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: () => <div className="text-right">Action</div>,
      cell: ({ row }) => {
        const app = row.original;
        return (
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
        );
      },
    },
  ];

  const table = useReactTable({
    data: initialApplications.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: initialApplications.totalPages,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Filter by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
        
        <select
          value={selectedCity}
          onChange={(e) => handleCityChange(e.target.value)}
          className="flex h-9 w-[200px] rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-foreground"
        >
          <option value="">All Cities</option>
          {MOROCCAN_CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader className="bg-muted/30">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="font-semibold text-xs uppercase tracking-wider text-muted-foreground py-4">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-muted/10 border-b last:border-0"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-4">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <CheckCircle2 className="h-8 w-8 text-green-500/50 mb-2" />
                    <p className="font-medium text-foreground">All Caught Up!</p>
                    <p className="text-sm">There are no pending role applications to verify.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('page', String(initialApplications.page - 1));
            router.push(`${pathname}?${params.toString()}`);
          }}
          disabled={initialApplications.page <= 1}
        >
          Previous
        </Button>
        <span className="text-sm text-muted-foreground px-2">
          Page {initialApplications.page} of {initialApplications.totalPages || 1}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('page', String(initialApplications.page + 1));
            router.push(`${pathname}?${params.toString()}`);
          }}
          disabled={initialApplications.page >= initialApplications.totalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
