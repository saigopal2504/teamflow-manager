import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate, projectStatusColors, getErrorMessage } from '../lib/utils';
import { PageSpinner } from '../components/Spinner';
import Spinner from '../components/Spinner';
import Modal from '../components/Modal';

function ProjectForm({ onClose }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', description: '', dueDate: '' });

  const mutation = useMutation({
    mutationFn: (data) => api.post('/projects', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Project created!');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form };
    if (!data.dueDate) delete data.dueDate;
    mutation.mutate(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1">Project Name *</label>
        <input
          className="input"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="My Awesome Project"
          required
          autoFocus
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
        <textarea
          className="input resize-none"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="What is this project about?"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1">Due Date</label>
        <input
          type="date"
          className="input"
          value={form.dueDate}
          onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
        />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mutation.isPending && <Spinner size="sm" />}
          Create Project
        </button>
      </div>
    </form>
  );
}

export default function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then((r) => r.data),
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Projects</h1>
          <p className="text-slate-400 mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          + New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-4xl mb-4">📁</p>
          <h3 className="text-lg font-semibold text-slate-100 mb-2">No projects yet</h3>
          <p className="text-slate-400 mb-6">Create your first project to get started.</p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project._id}
              to={`/projects/${project._id}`}
              className="card hover:border-slate-600 transition-all group block"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-slate-100 group-hover:text-blue-400 transition-colors line-clamp-1">
                  {project.name}
                </h3>
                <span className={`badge shrink-0 ml-2 ${projectStatusColors[project.status]}`}>
                  {project.status}
                </span>
              </div>

              {project.description && (
                <p className="text-sm text-slate-400 mb-4 line-clamp-2">{project.description}</p>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{project.taskCounts?.total || 0} tasks</span>
                <div className="flex items-center gap-3">
                  <span>{project.members?.length || 0} members</span>
                  {project.dueDate && <span>{formatDate(project.dueDate)}</span>}
                </div>
              </div>

              {project.taskCounts?.total > 0 && (
                <div className="mt-3">
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{
                        width: `${Math.round(
                          (project.taskCounts.done / project.taskCounts.total) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Project">
        <ProjectForm onClose={() => setShowCreate(false)} />
      </Modal>
    </div>
  );
}
