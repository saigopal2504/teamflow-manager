import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import {
  formatDate, isOverdue, statusColors, statusLabels,
  priorityColors, priorityLabels, getErrorMessage,
} from '../lib/utils';
import { PageSpinner } from '../components/Spinner';
import Spinner from '../components/Spinner';

export default function MyTasksPage() {
  const qc = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['my-tasks', filterStatus],
    queryFn: () => {
      const params = filterStatus ? `?status=${filterStatus}` : '';
      return api.get(`/tasks/my${params}`).then((r) => r.data);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/tasks/${id}`, { status }),
    onMutate: ({ id }) => setUpdatingId(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-tasks'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Status updated');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setUpdatingId(null),
  });

  if (isLoading) return <PageSpinner />;

  const overdueTasks = tasks.filter((t) => isOverdue(t.dueDate, t.status));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">My Tasks</h1>
        <p className="text-slate-400 mt-1">
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} assigned to you
          {overdueTasks.length > 0 && (
            <span className="text-red-400 ml-2">· {overdueTasks.length} overdue</span>
          )}
        </p>
      </div>

      <div className="flex gap-3">
        <select
          className="input w-auto text-sm"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
        </select>
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-4xl mb-4">✅</p>
          <h3 className="text-lg font-semibold text-slate-100 mb-2">
            {filterStatus ? 'No tasks with this status' : 'No tasks assigned to you'}
          </h3>
          <p className="text-slate-400">Tasks assigned to you will appear here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const overdue = isOverdue(task.dueDate, task.status);
            return (
              <div
                key={task._id}
                className={`card flex items-center gap-4 ${overdue ? 'border-red-900/50' : ''}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium text-slate-100 truncate">{task.title}</p>
                    {overdue && (
                      <span className="badge bg-red-900 text-red-300 shrink-0">Overdue</span>
                    )}
                  </div>
                  {task.description && (
                    <p className="text-xs text-slate-500 truncate">{task.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <Link
                      to={`/projects/${task.project?._id}`}
                      className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {task.project?.name}
                    </Link>
                    {task.dueDate && (
                      <span className={`text-xs ${overdue ? 'text-red-400' : 'text-slate-500'}`}>
                        · Due {formatDate(task.dueDate)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`badge ${priorityColors[task.priority]}`}>
                    {priorityLabels[task.priority]}
                  </span>

                  {/* Quick status update */}
                  <div className="relative">
                    {updatingId === task._id ? (
                      <Spinner size="sm" />
                    ) : (
                      <select
                        className="input w-auto text-xs py-1"
                        value={task.status}
                        onChange={(e) =>
                          updateMutation.mutate({ id: task._id, status: e.target.value })
                        }
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="todo">To Do</option>
                        <option value="in-progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                      </select>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
