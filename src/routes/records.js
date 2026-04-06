const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const recordService = require('../services/recordService');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorize('analyst', 'admin'),
  [
    query('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    query('category').optional().trim(),
    query('startDate').optional().isISO8601().withMessage('startDate must be a valid date (YYYY-MM-DD).'),
    query('endDate').optional().isISO8601().withMessage('endDate must be a valid date (YYYY-MM-DD).'),
    query('minAmount').optional().isFloat({ min: 0 }).withMessage('minAmount must be a positive number.'),
    query('maxAmount').optional().isFloat({ min: 0 }).withMessage('maxAmount must be a positive number.'),
    query('search').optional().trim(),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.'),
    query('sortBy').optional().isIn(['date', 'amount', 'type', 'category', 'created_at']),
    query('sortOrder').optional().isIn(['asc', 'desc']),
  ],
  validate,
  (req, res, next) => {
    try {
      const filters = {
        type:      req.query.type,
        category:  req.query.category,
        startDate: req.query.startDate,
        endDate:   req.query.endDate,
        minAmount: req.query.minAmount ? parseFloat(req.query.minAmount) : undefined,
        maxAmount: req.query.maxAmount ? parseFloat(req.query.maxAmount) : undefined,
        search:    req.query.search,
      };

      const pagination = {
        page:      req.query.page,
        limit:     req.query.limit,
        sortBy:    req.query.sortBy,
        sortOrder: req.query.sortOrder,
      };

      const result = recordService.getAllRecords(filters, pagination);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  authorize('analyst', 'admin'),
  [param('id').isUUID().withMessage('Invalid record ID format.')],
  validate,
  (req, res, next) => {
    try {
      const record = recordService.getRecordById(req.params.id);
      res.json({ success: true, data: { record } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  authorize('admin'),
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category').trim().notEmpty().withMessage('Category is required.'),
    body('date').isISO8601().withMessage('Date must be in YYYY-MM-DD format.'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description max 500 characters.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const record = recordService.createRecord({
        userId: req.user.id,
        ...req.body,
      });

      res.status(201).json({
        success: true,
        message: 'Record created.',
        data: { record },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isUUID().withMessage('Invalid record ID format.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category').optional().trim().notEmpty().withMessage('Category cannot be empty.'),
    body('date').optional().isISO8601().withMessage('Date must be in YYYY-MM-DD format.'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description max 500 characters.'),
  ],
  validate,
  (req, res, next) => {
    try {
      const record = recordService.updateRecord(req.params.id, req.body);
      res.json({ success: true, message: 'Record updated.', data: { record } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid record ID format.')],
  validate,
  (req, res, next) => {
    try {
      const result = recordService.deleteRecord(req.params.id);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
