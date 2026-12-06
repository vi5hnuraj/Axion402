'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ApiErrorBody } from '@/app/lib/types';

type Mode = 'login' | 'signup';
type Fields = 'username' | 'email' | 'password' | 'confirm_password';

const COPY = {
  login: {
    title: 'Welcome back',
    lead: 'Log in with your email and password.',
    submit: 'Log in',
    busy: 'Logging in…',
    switchText: 'New here?',
    switchLink: 'Create an account',
  },
  signup: {
    title: 'Create your account',
    lead: 'Pick a username, then an email and a password. No verification step.',
    submit: 'Create account',
    busy: 'Creating account…',
    switchText: 'Already have an account?',
    switchLink: 'Log in',
  },
} as const;

export default function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const copy = COPY[mode];
  const [values, setValues] = useState<Record<Fields, string>>({ username: '', email: '', password: '', confirm_password: '' });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: Fields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (mode === 'signup' && values.password !== values.confirm_password) {
      setErrors({ confirm_password: 'Passwords do not match' });
      return;
    }
    setBusy(true);
    try {
      const body = mode === 'signup' ? values : { email: values.email, password: values.password };
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as (ApiErrorBody & { error?: { details?: { fields?: Record<string, string> } } }) | null;
      if (res.ok) {
        // A full load, so the header picks up the new session cookie.
        window.location.assign(next);
        return;
      }
      const fields = data?.error?.details?.fields;
      if (fields && Object.keys(fields).length) setErrors(fields as Partial<Record<Fields, string>>);
      else setFormError(data?.error?.message ?? `The server answered ${res.status}`);
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  }

  const field = (key: Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
      <span className="text-sm text-zinc-300">{label}</span>
      <input
        className="field mt-1.5"
        value={values[key]}
        onChange={set(key)}
        required
        aria-invalid={errors[key] ? true : undefined}
        {...props}
      />
      {errors[key] && <span className="mt-1 block text-xs text-red-300">{errors[key]}</span>}
    </label>
  );

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="panel p-7 sm:p-8">
        <h1 className="display text-3xl">{copy.title}</h1>
        <p className="mt-2 text-sm muted">{copy.lead}</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && field('username', 'Username', { type: 'text', autoComplete: 'username', minLength: 3, maxLength: 24, placeholder: 'alice_01' })}
          {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
          {field('password', 'Password', {
            type: 'password',
            autoComplete: mode === 'signup' ? 'new-password' : 'current-password',
            minLength: mode === 'signup' ? 8 : undefined,
            placeholder: mode === 'signup' ? 'At least 8 characters' : undefined,
          })}
          {mode === 'signup' && field('confirm_password', 'Confirm password', { type: 'password', autoComplete: 'new-password' })}
          {formError && (
            <p role="alert" className="rounded-lg border border-red-900/70 bg-red-950/40 px-3 py-2 text-sm text-red-200">
              {formError}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full justify-center py-2.5" disabled={busy}>
            {busy ? copy.busy : copy.submit}
          </button>
        </form>
        <p className="mt-6 text-center text-sm muted">
          {copy.switchText}{' '}
          <Link className="link" href={`${mode === 'login' ? '/signup' : '/login'}${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`}>
            {copy.switchLink}
          </Link>
        </p>
      </div>
    </div>
  );
}
