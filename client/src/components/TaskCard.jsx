import { formatDate, isOverdue, statusColors, priorityColors, statusLabels, priorityLabels, getInitials } from '../lib/utils';

export default function TaskCard({ task, onClick }) {
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      onClick={() => onClick && onClick(task)}
      className={`card cursor-pointer hover:border-slate-600 transition-all group ${
        overdue ? 'border-red-900/50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-sm font-medium text-slate-100 group-hover:text-blue-400 transition-colors line-clamp-2">
          {task.title}
        </h3>
        <span className={`badge shrink-0 ${priorityColors[task.priority]}`}>
          {priorityLabels[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`badge ${statusColors[task.status]}`}>
          {statusLabels[task.status]}
        </span>

        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span className={`text-xs ${overdue ? 'text-red-400' : 'text-slate-500'}`}>
              {overdue ? '⚠ ' : ''}
              {formatDate(task.dueDate)}
            </span>
          )}
          {task.assignedTo && (
            <div
              className="w-6 h-6 bg-blue-700 rounded-full flex items-center justify-center text-xs font-bold text-white"
              title={task.assignedTo.name}
            >
              {getInitials(task.assignedTo.name)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
