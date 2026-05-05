import { format, isAfter, isBefore, parseISO } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '—';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'MMM d, yyyy');
  } catch {
    return '—';
  }
};

export const isOverdue = (dueDate, status) => {
  if (!dueDate || status === 'done') return false;
  return isBefore(typeof dueDate === 'string' ? parseISO(dueDate) : dueDate, new Date());
};

export const statusColors = {
  todo: 'bg-slate-700 text-slate-300',
  'in-progress': 'bg-blue-900 text-blue-300',
  review: 'bg-yellow-900 text-yellow-300',
  done: 'bg-green-900 text-green-300',
};

export const priorityColors = {
  low: 'bg-slate-700 text-slate-300',
  medium: 'bg-blue-900 text-blue-300',
  high: 'bg-orange-900 text-orange-300',
  urgent: 'bg-red-900 text-red-300',
};

export const statusLabels = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  review: 'Review',
  done: 'Done',
};

export const priorityLabels = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const projectStatusColors = {
  active: 'bg-green-900 text-green-300',
  completed: 'bg-blue-900 text-blue-300',
  archived: 'bg-slate-700 text-slate-400',
};

export const getInitials = (name = '') => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const getErrorMessage = (error) => {
  if (error?.response?.data?.errors) {
    return error.response.data.errors.map((e) => e.msg).join(', ');
  }
  return error?.response?.data?.message || error?.message || 'Something went wrong';
};
