import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { PageSpinner } from '../components/Spinner';
import { formatDate, isOverdue, statusColors, statusLabels, priorityColors, priorityLabels } from '../lib/utils';

const StatCard = ({ label, value, color = 'text-slate-100', sub }) => (
  <div className="card">
    <p className="text-sm text-slate-400 mb-1">{label}</p>
    <p className={`text-3xl font-bold ${color}`}>{value}</p>
    {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
  </div>
);

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/tasks/dashboard').then((r) => r.data),
  });

  if (isLoading) return <PageSpinner />;

  const completionRate = stats.tasks.total
    ? Math.round((stats.tasks.done / stats.tasks.total) * 100)
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">
          Good day, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-400 mt-1">Here's what's happening across your projects.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Projects" value={stats.projects} color="text-blue-400" />
        <StatCard label="Total Tasks" value={stats.tasks.total} />
        <StatCard
          label="My Tasks"
          value={stats.myTasks}
          color="text-purple-400"
        />
        <StatCard
          label="Overdue"
          value={stats.overdueTasks}
          color={stats.overdueTasks > 0 ? 'text-red-400' : 'text-green-400'}
        />
      </div>

      {/* Task status breakdown */}
      <div className="card">
        <h2 className="text-base font-semibold text-slate-100 mb-4">Task Status Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { key: 'todo', label: 'To Do', color: 'bg-slate-600' },
            { key: 'in-progress', label: 'In Progress', color: 'bg-blue-600' },
            { key: 'review', label: 'Review', color: 'bg-yellow-600' },
            { key: 'done', label: 'Done', color: 'bg-green-600' },
          ].map(({ key, label, color }) => (
            <div key={key} className="text-center">
              <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center text-xl font-bold text-white mx-auto mb-2`}>
                {stats.tasks[key] || 0}
              </div>
              <p className="text-xs text-slate-400">{label}</p>
            </div>
          ))}
        </div>

        {stats.tasks.total > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Completion</span>
              <span>{completionRate}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Recent tasks */}
      {stats.recentTasks?.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-slate-100 mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {stats.recentTasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <div
                  key={task._id}
                  className="card flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{task.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {task.project?.name}
                      {task.dueDate && (
                        <span className={overdue ? ' text-red-400' : ''}>
                          {' · '}
                          {overdue ? '⚠ Overdue · ' : ''}
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`badge ${priorityColors[task.priority]}`}>
                      {priorityLabels[task.priority]}
                    </span>
                    <span className={`badge ${statusColors[task.status]}`}>
                      {statusLabels[task.status]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {stats.tasks.total === 0 && (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">🚀</p>
          <h3 className="text-lg font-semibold text-slate-100 mb-2">Ready to get started?</h3>
          <p className="text-slate-400 mb-6">Create your first project and start tracking tasks.</p>
          <Link to="/projects" className="btn-primary">
            Create a Project
          </Link>
        </div>
      )}
    </div>
  );
}
