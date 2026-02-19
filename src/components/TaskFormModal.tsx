'use client';

import { useState, useEffect } from 'react';
import { z } from 'zod';
import { api } from '@/lib/api';
import type { Task, User } from '@/types';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']),
  priority: z.enum(['low', 'medium', 'high']),
  assignedTo: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface TaskFormModalProps {
  task?: Task;
  onClose: () => void;
  onSaved: (task: Task) => void;
}

export default function TaskFormModal({ task, onClose, onSaved }: TaskFormModalProps) {
  const isEdit = !!task;
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState<FormData['status']>(task?.status ?? 'todo');
  const [priority, setPriority] = useState<FormData['priority']>(task?.priority ?? 'medium');
  const [assignedTo, setAssignedTo] = useState(task?.assignedTo?._id ?? '');
  const [users, setUsers] = useState<User[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await api.users.list({ limit: 100 });
      if (data?.users) setUsers(data.users);
    })();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse({
      title,
      description,
      status,
      priority,
      assignedTo: assignedTo || undefined,
    });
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
    const assignedUser = assignedTo
      ? users.find((u) => u.id === assignedTo) ?? null
      : null;
    const assignedToPayload = assignedUser
      ? { _id: assignedUser.id, name: assignedUser.name, email: assignedUser.email }
      : null;
    if (isEdit) {
      const { data, error } = await api.tasks.update(task._id, {
        title,
        description,
        status,
        priority,
        assignedTo: assignedToPayload,
      });
      setSubmitting(false);
      if (error) setErrors({ form: error });
      else if (data?.task) onSaved(data.task);
    } else {
      const { data, error } = await api.tasks.create({
        title,
        description,
        status,
        priority,
        assignedTo: assignedToPayload,
      });
      setSubmitting(false);
      if (error) setErrors({ form: error });
      else if (data?.task) onSaved(data.task);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-xl font-semibold text-cyan-400">
          {isEdit ? 'Edit task' : 'New task'}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errors.form && (
            <p className="rounded bg-red-500/20 px-3 py-2 text-sm text-red-400">{errors.form}</p>
          )}
          <div>
            <label className="mb-1 block text-sm text-slate-400">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
            {errors.title && <p className="mt-1 text-sm text-red-400">{errors.title}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-400">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-slate-400">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FormData['status'])}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-400">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as FormData['priority'])}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-400">Assign to</label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-900 hover:bg-cyan-400 disabled:opacity-50"
            >
              {submitting ? 'Saving…' : isEdit ? 'Save' : 'Create'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-600 px-4 py-2 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
