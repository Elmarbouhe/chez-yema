'use client';

import { useActionState } from 'react';
import { signInWithPassword, type SignInState } from '@/app/admin/(protected)/actions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';

export default function LoginForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signInWithPassword,
    undefined,
  );

  return (
    <form action={action} className="space-y-5" noValidate>
      {/* Global error message */}
      {state?.message && (
        <Alert variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <AlertDescription className="text-xs font-semibold">{state.message}</AlertDescription>
        </Alert>
      )}

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Email address
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="admin@chez-yemma.com"
          required
          disabled={pending}
          aria-describedby={state?.errors?.email ? 'email-error' : undefined}
          className={state?.errors?.email ? 'border-destructive focus-visible:ring-destructive' : 'border-border'}
        />
        {state?.errors?.email && (
          <p id="email-error" className="text-xs text-destructive font-medium mt-1">
            {state.errors.email[0]}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-2">
        <Label htmlFor="password" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
          disabled={pending}
          aria-describedby={
            state?.errors?.password ? 'password-error' : undefined
          }
          className={state?.errors?.password ? 'border-destructive focus-visible:ring-destructive' : 'border-border'}
        />
        {state?.errors?.password && (
          <p id="password-error" className="text-xs text-destructive font-medium mt-1">
            {state.errors.password[0]}
          </p>
        )}
      </div>

      {/* Submit */}
      <Button
        type="submit"
        disabled={pending}
        id="sign-in-btn"
        className="w-full mt-6 h-10 font-bold"
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>Signing in…</span>
          </>
        ) : (
          'Sign in'
        )}
      </Button>
    </form>
  );
}
