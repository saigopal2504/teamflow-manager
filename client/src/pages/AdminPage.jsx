import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { formatDate, getInitials, getErrorMessage } from '../lib/utils';
import { PageSpinner } from '../components/Spinner';
import Spinner from '../components/Spinner';

export default function AdminPage() {
  const { user: currentUser } = useAuthStore();
  const qc = useQueryClient();
  const [updatingId, setUpdatingId] = useState(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.get('/users').then((r) => r.data),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }) => api.put(`/users/${id}/role`, { role }),
    onMutate: ({ id }) => setUpdatingId(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Role updated');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setUpdatingId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) return <PageSpinner />;

  const admins = users.filter((u) => u.role === 'admin');
  const members = users.filter((u) => u.role === 'member');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Admin Panel</h1>
        <p className="text-slate-400 mt-1">
          {users.length} users · {admins.length} admins · {members.length} members
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-3xl font-bold text-slate-100">{users.length}</p>
          <p className="text-sm text-slate-400 mt-1">Total Users</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-blue-400">{admins.length}</p>
          <p className="text-sm text-slate-400 mt-1">Admins</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-slate-300">{members.length}</p>
          <p className="text-sm text-slate-400 mt-1">Members</p>
        </div>
      </div>

      {/* Users table */}
      <div>
        <h2 className="text-base font-semibold text-slate-100 mb-4">All Users</h2>
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u._id} className="card flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0">
                {getInitials(u.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-100">{u.name}</p>
                  {u._id === currentUser?._id && (
                    <span className="badge bg-blue-900 text-blue-300 text-xs">You</span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{u.email}</p>
                <p className="text-xs text-slate-600 mt-0.5">Joined {formatDate(u.createdAt)}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {updatingId === u._id ? (
                  <Spinner size="sm" />
                ) : (
                  <select
                    className="input w-auto text-xs py-1"
                    value={u.role}
                    disabled={u._id === currentUser?._id}
                    onChange={(e) =>
                      updateRoleMutation.mutate({ id: u._id, role: e.target.value })
                    }
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                )}

                {u._id !== currentUser?._id && (
                  <button
                    className="btn-danger text-xs py-1 px-3"
                    onClick={() => {
                      if (confirm(`Delete user ${u.name}? This cannot be undone.`)) {
                        deleteMutation.mutate(u._id);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
