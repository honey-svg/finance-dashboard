const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const userService = require('../services/userService');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/', (req, res, next) => {
  try {
    const users = userService.getAllUsers();
    res.json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID format.')],
  validate,
  (req, res, next) => {
    try {
      const user = userService.getUserById(req.params.id);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/role',
  [
    param('id').isUUID().withMessage('Invalid user ID format.'),
    body('role').isIn(['viewer', 'analyst', 'admin']).withMessage('Role must be viewer, analyst, or admin.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const user = userService.updateUserRole(req.params.id, req.body.role);
      res.json({ success: true, message: 'Role updated.', data: { user } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/status',
  [
    param('id').isUUID().withMessage('Invalid user ID format.'),
    body('isActive').isBoolean().withMessage('isActive must be a boolean.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const user = userService.updateUserStatus(req.params.id, req.body.isActive);
      res.json({ success: true, message: 'Status updated.', data: { user } });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID format.'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const user = userService.updateUserProfile(req.params.id, req.body);
      res.json({ success: true, message: 'Profile updated.', data: { user } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID format.')],
  validate,
  (req, res, next) => {
    try {
      // Prevent admin from deleting themselves
      if (req.params.id === req.user.id) {
        return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
      }

      const result = userService.deleteUser(req.params.id);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
