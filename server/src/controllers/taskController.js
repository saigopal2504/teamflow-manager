const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');

// Helper: check if user has access to a project
const hasProjectAccess = (project, userId, userRole) => {
  if (userRole === 'admin') return true;
  if (project.owner.toString() === userId.toString()) return true;
  return project.members.some((m) => m.user.toString() === userId.toString());
};

const isProjectAdmin = (project, userId, userRole) => {
  if (userRole === 'admin') return true;
  if (project.owner.toString() === userId.toString()) return true;
  const member = project.members.find((m) => m.user.toString() === userId.toString());
  return member && member.role === 'admin';
};

// @desc    Get tasks for a project
// @route   GET /api/tasks/project/:projectId
// @access  Private (project member)
const getProjectTasks = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (!hasProjectAccess(project, req.user._id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { status, priority, assignedTo } = req.query;
    const filter = { project: req.params.projectId };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Get tasks assigned to current user
// @route   GET /api/tasks/my
// @access  Private
const getMyTasks = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { assignedTo: req.user._id };
    if (status) filter.status = status;

    const tasks = await Task.find(filter)
      .populate('project', 'name status')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard stats
// @route   GET /api/tasks/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Projects user is part of
    const projects = await Project.find({
      $or: [{ owner: userId }, { 'members.user': userId }],
    });
    const projectIds = projects.map((p) => p._id);

    const now = new Date();

    // All tasks in user's projects
    const [taskStats, myTasks, overdueTasks, recentTasks] = await Promise.all([
      Task.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.countDocuments({ assignedTo: userId }),
      Task.countDocuments({
        project: { $in: projectIds },
        dueDate: { $lt: now },
        status: { $ne: 'done' },
      }),
      Task.find({ project: { $in: projectIds } })
        .sort({ updatedAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('assignedTo', 'name email'),
    ]);

    const stats = { todo: 0, 'in-progress': 0, review: 0, done: 0, total: 0 };
    taskStats.forEach(({ _id, count }) => {
      stats[_id] = count;
      stats.total += count;
    });

    res.json({
      projects: projects.length,
      tasks: stats,
      myTasks,
      overdueTasks,
      recentTasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private (project member)
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name owner members')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project._id);
    if (!hasProjectAccess(project, req.user._id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Private (project member)
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, project: projectId, assignedTo, priority, dueDate, tags } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (!hasProjectAccess(project, req.user._id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Validate assignee is a project member
    if (assignedTo) {
      const isValidAssignee =
        project.owner.toString() === assignedTo ||
        project.members.some((m) => m.user.toString() === assignedTo);
      if (!isValidAssignee) {
        return res.status(400).json({ message: 'Assignee must be a project member' });
      }
    }

    const task = await Task.create({
      title,
      description,
      project: projectId,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      priority,
      dueDate,
      tags,
    });

    await task.populate('assignedTo', 'name email');
    await task.populate('createdBy', 'name email');

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (project member — status only; project admin — all fields)
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!hasProjectAccess(project, req.user._id, req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const canEditAll = isProjectAdmin(project, req.user._id, req.user.role);
    const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    const { title, description, assignedTo, priority, dueDate, tags, status } = req.body;

    // Members can only update status of their own tasks
    if (!canEditAll && !isAssignee) {
      return res.status(403).json({ message: 'You can only update tasks assigned to you' });
    }

    if (canEditAll) {
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority !== undefined) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate;
      if (tags !== undefined) task.tags = tags;
      if (assignedTo !== undefined) {
        if (assignedTo) {
          const isValidAssignee =
            project.owner.toString() === assignedTo ||
            project.members.some((m) => m.user.toString() === assignedTo);
          if (!isValidAssignee) {
            return res.status(400).json({ message: 'Assignee must be a project member' });
          }
        }
        task.assignedTo = assignedTo || null;
      }
    }

    if (status !== undefined) task.status = status;

    await task.save();
    await task.populate('assignedTo', 'name email');
    await task.populate('createdBy', 'name email');

    res.json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (project admin or task creator)
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    const canDelete =
      isProjectAdmin(project, req.user._id, req.user.role) ||
      task.createdBy.toString() === req.user._id.toString();

    if (!canDelete) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await task.deleteOne();
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjectTasks,
  getMyTasks,
  getDashboardStats,
  getTask,
  createTask,
  updateTask,
  deleteTask,
};
