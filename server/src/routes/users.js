const express = require('express');
const {
  getUsers,
  getUserById,
  updateUserRole,
  deleteUser,
  searchUsers,
} = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/search', searchUsers);
router.get('/', adminOnly, getUsers);
router.get('/:id', adminOnly, getUserById);
router.put('/:id/role', adminOnly, updateUserRole);
router.delete('/:id', adminOnly, deleteUser);

module.exports = router;
