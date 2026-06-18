'use client';

import { useActionState } from 'react';
import { signInWithPassword, type SignInState } from '@/app/admin/(protected)/actions';

export default function LoginForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signInWithPassword,
    undefined,
  );

  return (
    <form action={action} className="login-form" noValidate>
      {/* Global error message */}
      {state?.message && (
        <div className="form-error-banner" role="alert" aria-live="polite">
          <span className="error-icon">⚠</span>
          {state.message}
        </div>
      )}

      {/* Email */}
      <div className="form-group">
        <label htmlFor="email" className="form-label">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="admin@chez-yemma.com"
          required
          disabled={pending}
          aria-describedby={state?.errors?.email ? 'email-error' : undefined}
          className={`form-input ${state?.errors?.email ? 'input-error' : ''}`}
        />
        {state?.errors?.email && (
          <p id="email-error" className="field-error">
            {state.errors.email[0]}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="form-group">
        <label htmlFor="password" className="form-label">
          Password
        </label>
        <input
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
          className={`form-input ${state?.errors?.password ? 'input-error' : ''}`}
        />
        {state?.errors?.password && (
          <p id="password-error" className="field-error">
            {state.errors.password[0]}
          </p>
        )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={pending}
        id="sign-in-btn"
        className="btn-primary"
      >
        {pending ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          'Sign in'
        )}
      </button>
    </form>
  );
}
