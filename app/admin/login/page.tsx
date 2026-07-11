import type { Metadata } from 'next';
import LoginForm from './LoginForm';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Utensils } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Admin Sign In — Chez Yemma',
  description: 'Secure admin portal for Chez Yemma management.',
};

export default function LoginPage() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-background px-4 relative overflow-hidden">
      {/* Decorative backdrop elements */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-primary/10 blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-amber-500/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(120,119,198,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(120,119,198,0.03)_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      <Card className="w-full max-w-[420px] bg-card/75 backdrop-blur-lg border border-border shadow-2xl relative z-10 rounded-2xl">
        <CardHeader className="flex flex-col items-center text-center pb-2 pt-8 px-8">
          {/* Logo / Brand */}
          <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 border border-primary/20 shadow-inner">
            <Utensils className="h-6 w-6" />
          </div>
          <CardHeader className="p-0">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Chez Yemma</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-wider mt-1">Admin Portal</p>
          </CardHeader>

          <div className="h-px bg-border my-6 w-full" />

          {/* Heading */}
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">Welcome back</h2>
            <p className="text-sm text-muted-foreground">
              Sign in to manage your platform.
            </p>
          </div>
        </CardHeader>

        <CardContent className="px-8 pb-8 pt-4">
          {/* Form */}
          <LoginForm />

          {/* Footer note */}
          <p className="text-[11px] text-muted-foreground text-center mt-6">
            This portal is restricted to administrators only.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

