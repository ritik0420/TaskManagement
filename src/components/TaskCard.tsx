'use client';

import type { Task } from '@/types';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onDragStart: (e: React.DragEvent) => void;
  isDragging?: boolean;
}

const priorityColors: Record<string, string> = {
  low: 'bg-slate-500/30 text-slate-300',
  medium: 'bg-amber-500/30 text-amber-200',
  high: 'bg-red-500/30 text-red-200',
};

export default function TaskCard({ task, onEdit, onDelete, onDragStart, isDragging }: TaskCardProps) {
  const priorityClass = priorityColors[task.priority] || priorityColors.medium;
  const assignee = task.assignedTo?.name || 'Unassigned';

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`cursor-grab rounded-lg border border-slate-700 bg-slate-800/80 p-3 shadow transition active:cursor-grabbing ${isDragging ? 'opacity-50' : 'hover:border-slate-600'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium text-slate-100 line-clamp-2">{task.title}</h3>
        <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${priorityClass}`}>
          {task.priority}
        </span>
      </div>
      {task.description && (
        <p className="mt-1 text-sm text-slate-400 line-clamp-2">{task.description}</p>
      )}
      <p className="mt-2 text-xs text-slate-500">→ {assignee}</p>
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => onEdit(task)}
          className="text-xs text-cyan-400 hover:underline"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(task._id)}
          className="text-xs text-red-400 hover:underline"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
