'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';

export default function DashboardLayout({
  children,
}: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="w-full border-b border-slate-800 bg-slate-900/80 md:w-56 md:border-b-0 md:border-r">
          <div className="flex h-14 items-center justify-between px-4 md:justify-center md:border-b md:border-slate-800">
            <span className="font-semibold text-cyan-400">Task Manager</span>
          </div>
          <nav className="flex gap-2 p-4 md:flex-col">
            <Link
              href="/dashboard"
              className={`rounded-lg px-4 py-2 text-sm transition ${pathname === '/dashboard' ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              Board
            </Link>
            {isAdmin && (
              <Link
                href="/dashboard/users"
                className={`rounded-lg px-4 py-2 text-sm transition ${pathname === '/dashboard/users' ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
              >
                Users
              </Link>
            )}
          </nav>
          <div className="mt-auto border-t border-slate-800 p-4">
            <p className="truncate px-2 text-sm text-slate-400">{user?.email}</p>
            <p className="truncate px-2 text-xs text-slate-500 capitalize">{user?.role}</p>
            <button
              onClick={handleLogout}
              className="mt-2 w-full rounded-lg px-4 py-2 text-left text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              Sign out
            </button>
          </div>
        </aside>
        <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
      </div>
    </ProtectedRoute>
  );
}
