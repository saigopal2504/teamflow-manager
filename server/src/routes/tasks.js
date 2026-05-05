const express = require('express');
const { body } = require('express-validator');
const {
  getProjectTasks,
  getMyTasks,
  getDashboardStats,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardStats);
router.get('/my', getMyTasks);
router.get('/project/:projectId', getProjectTasks);

router
  .route('/')
  .post(
    [
      body('title').trim().notEmpty().withMessage('Task title is required'),
      body('project').notEmpty().withMessage('Project ID is required'),
      body('priority')
        .optional()
        .isIn(['low', 'medium', 'high', 'urgent'])
        .withMessage('Invalid priority'),
    ],
    createTask
  );

router
  .route('/:id')
  .get(getTask)
  .put(
    [
      body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
      body('status')
        .optional()
        .isIn(['todo', 'in-progress', 'review', 'done'])
        .withMessage('Invalid status'),
      body('priority')
        .optional()
        .isIn(['low', 'medium', 'high', 'urgent'])
        .withMessage('Invalid priority'),
    ],
    updateTask
  )
  .delete(deleteTask);

module.exports = router;
