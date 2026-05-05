import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuthStore } from '../store/authStore';
import {
  formatDate, statusColors, statusLabels, priorityColors, priorityLabels,
  projectStatusColors, getInitials, getErrorMessage, isOverdue,
} from '../lib/utils';
import { PageSpinner } from '../components/Spinner';
import Spinner from '../components/Spinner';
import Modal from '../components/Modal';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];

function AddMemberForm({ projectId, onClose }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');

  const mutation = useMutation({
    mutationFn: () => api.post(`/projects/${projectId}/members`, { email, role }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success('Member added!');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1">Email Address</label>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="member@example.com"
          autoFocus
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div className="flex justify-end gap-3">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button
          className="btn-primary"
          onClick={() => mutation.mutate()}
          disabled={!email || mutation.isPending}
        >
          {mutation.isPending && <Spinner size="sm" />}
          Add Member
        </button>
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState('board');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then((r) => r.data),
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', id, filterStatus, filterPriority],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterPriority) params.set('priority', filterPriority);
      return api.get(`/tasks/project/${id}?${params}`).then((r) => r.data);
    },
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      navigate('/projects');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId) => api.delete(`/projects/${id}/members/${userId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', id] });
      toast.success('Member removed');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Task deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }) => api.put(`/tasks/${taskId}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (projectLoading) return <PageSpinner />;
  if (!project) return <div className="text-slate-400">Project not found.</div>;

  const isOwner = project.owner._id === user?._id;
  const memberEntry = project.members?.find((m) => m.user._id === user?._id);
  const isProjectAdmin = isOwner || memberEntry?.role === 'admin' || user?.role === 'admin';

  // Build members list including owner for task assignment
  const allMembers = [
    { user: project.owner, role: 'admin' },
    ...(project.members || []),
  ];

  const tasksByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.key] = tasks.filter((t) => t.status === col.key);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-slate-100">{project.name}</h1>
            <span className={`badge ${projectStatusColors[project.status]}`}>
              {project.status}
            </span>
          </div>
          {project.description && (
            <p className="text-slate-400 text-sm">{project.description}</p>
          )}
          <p className="text-xs text-slate-500 mt-1">
            Owner: {project.owner.name}
            {project.dueDate && ` · Due ${formatDate(project.dueDate)}`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isProjectAdmin && (
            <>
              <button className="btn-secondary" onClick={() => setShowAddMember(true)}>
                + Member
              </button>
              <button className="btn-primary" onClick={() => setShowAddTask(true)}>
                + Task
              </button>
            </>
          )}
          {isOwner && (
            <button
              className="btn-danger"
              onClick={() => {
                if (confirm('Delete this project and all its tasks?')) {
                  deleteMutation.mutate();
                }
              }}
              disabled={deleteMutation.isPending}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-800">
        {['board', 'list', 'members'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Filters */}
      {(activeTab === 'board' || activeTab === 'list') && (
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
          <select
            className="input w-auto text-sm"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      )}

      {/* Board View */}
      {activeTab === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => (
            <div key={col.key} className="bg-slate-900/50 rounded-xl p-3 border border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-300">{col.label}</h3>
                <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                  {tasksByStatus[col.key]?.length || 0}
                </span>
              </div>
              <div className="space-y-2">
                {tasksByStatus[col.key]?.map((task) => (
                  <div key={task._id} className="relative group/task">
                    <TaskCard task={task} onClick={() => setEditingTask(task)} />
                    {isProjectAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this task?')) deleteTaskMutation.mutate(task._id);
                        }}
                        className="absolute top-2 right-2 opacity-0 group-hover/task:opacity-100 text-slate-500 hover:text-red-400 transition-all text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                {tasksByStatus[col.key]?.length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">No tasks</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {activeTab === 'list' && (
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <div className="text-center py-12 text-slate-400">No tasks found.</div>
          ) : (
            tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <div
                  key={task._id}
                  className={`card flex items-center gap-4 cursor-pointer hover:border-slate-600 transition-all ${
                    overdue ? 'border-red-900/50' : ''
                  }`}
                  onClick={() => setEditingTask(task)}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{task.title}</p>
                    {task.description && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{task.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`badge ${priorityColors[task.priority]}`}>
                      {priorityLabels[task.priority]}
                    </span>
                    <span className={`badge ${statusColors[task.status]}`}>
                      {statusLabels[task.status]}
                    </span>
                    {task.dueDate && (
                      <span className={`text-xs ${overdue ? 'text-red-400' : 'text-slate-500'}`}>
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
                    {isProjectAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this task?')) deleteTaskMutation.mutate(task._id);
                        }}
                        className="text-slate-500 hover:text-red-400 transition-colors ml-1"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Members View */}
      {activeTab === 'members' && (
        <div className="space-y-3">
          {/* Owner */}
          <div className="card flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0">
              {getInitials(project.owner.name)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-100">{project.owner.name}</p>
              <p className="text-xs text-slate-500">{project.owner.email}</p>
            </div>
            <span className="badge bg-blue-900 text-blue-300">Owner</span>
          </div>

          {/* Members */}
          {project.members?.map((m) => (
            <div key={m.user._id} className="card flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0">
                {getInitials(m.user.name)}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-100">{m.user.name}</p>
                <p className="text-xs text-slate-500">{m.user.email}</p>
              </div>
              <span className={`badge ${m.role === 'admin' ? 'bg-purple-900 text-purple-300' : 'bg-slate-700 text-slate-300'}`}>
                {m.role}
              </span>
              {isOwner && (
                <button
                  onClick={() => {
                    if (confirm(`Remove ${m.user.name} from project?`)) {
                      removeMemberMutation.mutate(m.user._id);
                    }
                  }}
                  className="text-slate-500 hover:text-red-400 transition-colors text-sm"
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          {isProjectAdmin && (
            <button className="btn-secondary w-full" onClick={() => setShowAddMember(true)}>
              + Add Member
            </button>
          )}
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={showAddTask} onClose={() => setShowAddTask(false)} title="New Task">
        <TaskForm
          projectId={id}
          members={allMembers}
          onClose={() => setShowAddTask(false)}
        />
      </Modal>

      <Modal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        title="Edit Task"
      >
        {editingTask && (
          <TaskForm
            projectId={id}
            members={allMembers}
            task={editingTask}
            onClose={() => setEditingTask(null)}
          />
        )}
      </Modal>

      <Modal isOpen={showAddMember} onClose={() => setShowAddMember(false)} title="Add Member">
        <AddMemberForm projectId={id} onClose={() => setShowAddMember(false)} />
      </Modal>
    </div>
  );
}
