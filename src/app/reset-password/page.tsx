'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { api } from '@/lib/api';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: 'Passwords must match', path: ['confirm'] });

function ResetForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse({ password, confirm });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as string;
        if (!fieldErrors[path]) fieldErrors[path] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    if (!token) {
      setErrors({ form: 'Missing reset token. Use the link from your email.' });
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { error } = await api.auth.resetPassword(token, password);
    setSubmitting(false);
    if (error) setErrors({ form: error });
    else setDone(true);
  };

  if (!token) {
    return (
      <p className="text-slate-300">
        Missing reset token. Please use the link from your email, or request a new reset from{' '}
        <Link href="/forgot-password" className="text-cyan-400 hover:underline">forgot password</Link>.
      </p>
    );
  }

  if (done) {
    return (
      <p className="text-slate-300">
        Your password has been reset.{' '}
        <Link href="/login" className="text-cyan-400 hover:underline">Sign in</Link>.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {errors.form && (
        <p className="rounded bg-red-500/20 px-3 py-2 text-sm text-red-400">{errors.form}</p>
      )}
      <div>
        <label className="mb-1 block text-sm text-slate-400">New password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          placeholder="At least 8 characters"
        />
        {errors.password && <p className="mt-1 text-sm text-red-400">{errors.password}</p>}
      </div>
      <div>
        <label className="mb-1 block text-sm text-slate-400">Confirm password</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          placeholder="Repeat password"
        />
        {errors.confirm && <p className="mt-1 text-sm text-red-400">{errors.confirm}</p>}
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-900 hover:bg-cyan-400 disabled:opacity-50"
      >
        {submitting ? 'Resetting…' : 'Reset password'}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900/50 p-8 shadow-xl">
        <h1 className="mb-6 text-2xl font-semibold text-cyan-400">Reset password</h1>
        <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
          <ResetForm />
        </Suspense>
        <p className="mt-6 text-center text-sm text-slate-400">
          <Link href="/login" className="text-cyan-400 hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
