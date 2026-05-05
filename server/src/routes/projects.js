const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  updateMemberRole,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getProjects)
  .post(
    [body('name').trim().notEmpty().withMessage('Project name is required')],
    createProject
  );

router
  .route('/:id')
  .get(getProject)
  .put(
    [body('name').optional().trim().notEmpty().withMessage('Project name cannot be empty')],
    updateProject
  )
  .delete(deleteProject);

router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);
router.put('/:id/members/:userId', updateMemberRole);

module.exports = router;
