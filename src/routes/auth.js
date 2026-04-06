const express = require('express');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const userService = require('../services/userService');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage('Role must be viewer, analyst, or admin.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const user = userService.createUser(req.body);
      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully.',
        data: { user, token },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = userService.authenticateUser(email, password);

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      });

      res.json({
        success: true,
        message: 'Login successful.',
        data: { user, token },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = router;
