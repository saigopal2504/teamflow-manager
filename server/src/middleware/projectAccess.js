const Project = require('../models/Project');

// Attach project to req and check membership
const requireProjectMember = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.project || req.params.id;
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    const member = project.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!isOwner && !member) {
      return res.status(403).json({ message: 'Access denied: Not a project member' });
    }

    req.project = project;
    req.projectRole = isOwner ? 'admin' : member.role;
    next();
  } catch (error) {
    next(error);
  }
};

// Only project admin (owner or member with admin role) can proceed
const requireProjectAdmin = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    const member = project.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );
    const isProjectAdmin = isOwner || (member && member.role === 'admin');

    // Global admins also pass
    if (!isProjectAdmin && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: Project admin required' });
    }

    req.project = project;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireProjectMember, requireProjectAdmin };
