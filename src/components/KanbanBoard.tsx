'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSocket } from '@/lib/socket';
import { api } from '@/lib/api';
import type { Task, TaskStatus } from '@/types';
import TaskCard from './TaskCard';
import TaskFormModal from './TaskFormModal';

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const fetchTasks = useCallback(async () => {
    const { data } = await api.tasks.list({ limit: 200 });
    if (data?.tasks) setTasks(data.tasks);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onCreated = (payload: { task: Task }) =>
      setTasks((prev) =>
        prev.some((t) => t._id === payload.task._id) ? prev : [...prev, payload.task]
      );
    const onUpdated = (payload: { task: Task }) =>
      setTasks((prev) => prev.map((t) => (t._id === payload.task._id ? payload.task : t)));
    const onMoved = (payload: { task: Task }) =>
      setTasks((prev) => prev.map((t) => (t._id === payload.task._id ? payload.task : t)));
    const onDeleted = (payload: { taskId: string }) =>
      setTasks((prev) => prev.filter((t) => t._id !== payload.taskId));
    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:moved', onMoved);
    socket.on('task:deleted', onDeleted);
    return () => {
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:moved', onMoved);
      socket.off('task:deleted', onDeleted);
    };
  }, []);

  const handleDragStart = (e: React.DragEvent, task: Task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task._id);
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  const handleDragLeave = () => setDragOverColumn(null);

  const handleDrop = async (e: React.DragEvent, newStatus: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (!draggedTask || draggedTask.status === newStatus) {
      setDraggedTask(null);
      return;
    }
    setDraggedTask(null);
    const { error } = await api.tasks.move(draggedTask._id, newStatus);
    if (error) return;
    setTasks((prev) =>
      prev.map((t) => (t._id === draggedTask._id ? { ...t, status: newStatus } : t))
    );
  };

  const handleEdit = (task: Task) => setEditingTask(task);
  const handleCloseEdit = () => setEditingTask(null);
  const handleSaved = (task: Task) => {
    setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    setEditingTask(null);
  };

  const handleCreate = () => setCreateOpen(true);
  const handleCreated = (task: Task) => {
    setTasks((prev) => [...prev, task]);
    setCreateOpen(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await api.tasks.delete(id);
    if (!error) setTasks((prev) => prev.filter((t) => t._id !== id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">Task Board</h1>
        <button
          onClick={handleCreate}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-cyan-400"
        >
          New task
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.id);
          const isOver = dragOverColumn === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`min-h-[320px] rounded-xl border-2 border-dashed p-4 transition ${
                isOver ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700 bg-slate-900/40'
              }`}
            >
              <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-400">
                {col.label} ({columnTasks.length})
              </h2>
              <div className="space-y-2">
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onDragStart={(e) => handleDragStart(e, task)}
                    isDragging={draggedTask?._id === task._id}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {createOpen && (
        <TaskFormModal onClose={() => setCreateOpen(false)} onSaved={handleCreated} />
      )}
      {editingTask && (
        <TaskFormModal
          task={editingTask}
          onClose={handleCloseEdit}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
