'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { User, Role } from '@/types';
import { z } from 'zod';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  role: z.enum(['admin', 'manager', 'user']),
});

export default function UsersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'user' as Role });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.replace('/dashboard');
      return;
    }
  }, [user, router]);

  const fetchUsers = useCallback(async (page = 1) => {
    const { data } = await api.users.list({ page, limit: 10 });
    if (data) {
      setUsers(data.users);
      setPagination(data.pagination);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') fetchUsers(pagination.page);
  }, [user?.role, pagination.page, fetchUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = createUserSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const path = err.path[0] as string;
        if (!fieldErrors[path]) fieldErrors[path] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { error } = await api.users.create(form);
    setSubmitting(false);
    if (error) setErrors({ form: error });
    else {
      setModalOpen(false);
      setForm({ email: '', password: '', name: '', role: 'user' });
      fetchUsers(pagination.page);
    }
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">Users</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-cyan-400"
        >
          Add user
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900/40">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-700 bg-slate-800/80">
                <th className="px-4 py-3 text-slate-400">Name</th>
                <th className="px-4 py-3 text-slate-400">Email</th>
                <th className="px-4 py-3 text-slate-400">Role</th>
                <th className="px-4 py-3 text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                  <td className="px-4 py-3 text-slate-200">{u.name}</td>
                  <td className="px-4 py-3 text-slate-400">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-slate-400">{u.role}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={async () => {
                        if (confirm('Delete this user?')) {
                          await api.users.delete(u.id);
                          fetchUsers(pagination.page);
                        }
                      }}
                      className="text-red-400 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 border-t border-slate-700 p-3">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                className="rounded px-3 py-1 text-slate-400 disabled:opacity-50 hover:bg-slate-800"
              >
                Previous
              </button>
              <span className="py-1 text-slate-400">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                className="rounded px-3 py-1 text-slate-400 disabled:opacity-50 hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setModalOpen(false)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-xl font-semibold text-cyan-400">Add user</h2>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              {errors.form && <p className="rounded bg-red-500/20 px-3 py-2 text-sm text-red-400">{errors.form}</p>}
              <div>
                <label className="mb-1 block text-sm text-slate-400">Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100"
                />
                {errors.name && <p className="mt-1 text-sm text-red-400">{errors.name}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-400">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100"
                />
                {errors.email && <p className="mt-1 text-sm text-red-400">{errors.email}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-400">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100"
                />
                {errors.password && <p className="mt-1 text-sm text-red-400">{errors.password}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-400">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
                  className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100"
                >
                  <option value="user">User</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={submitting} className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-900 hover:bg-cyan-400 disabled:opacity-50">
                  Create
                </button>
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-600 px-4 py-2 text-slate-300 hover:bg-slate-800">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
