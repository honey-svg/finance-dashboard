const express = require('express');
const { query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const dashboardService = require('../services/dashboardService');

const router = express.Router();

router.use(authenticate, authorize('viewer', 'analyst', 'admin'));

// Common date filter validators
const dateFilters = [
  query('startDate').optional().isISO8601().withMessage('startDate must be a valid date.'),
  query('endDate').optional().isISO8601().withMessage('endDate must be a valid date.'),
];

router.get('/overview', dateFilters, validate, (req, res, next) => {
  try {
    const data = dashboardService.getOverview({
      startDate: req.query.startDate,
      endDate:   req.query.endDate,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', dateFilters, validate, (req, res, next) => {
  try {
    const data = dashboardService.getCategoryBreakdown({
      startDate: req.query.startDate,
      endDate:   req.query.endDate,
    });
    res.json({ success: true, data: { categories: data } });
  } catch (err) {
    next(err);
  }
});

router.get('/trends/monthly', dateFilters, validate, (req, res, next) => {
  try {
    const data = dashboardService.getMonthlyTrends({
      startDate: req.query.startDate,
      endDate:   req.query.endDate,
    });
    res.json({ success: true, data: { trends: data } });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/trends/weekly',
  [query('weeks').optional().isInt({ min: 1, max: 52 }).withMessage('Weeks must be between 1 and 52.')],
  validate,
  (req, res, next) => {
    try {
      const weeks = parseInt(req.query.weeks) || 12;
      const data = dashboardService.getWeeklyTrends(weeks);
      res.json({ success: true, data: { trends: data } });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/recent',
  [query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50.')],
  validate,
  (req, res, next) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const data = dashboardService.getRecentActivity(limit);
      res.json({ success: true, data: { records: data } });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/top-categories',
  [query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('Limit must be between 1 and 20.')],
  validate,
  (req, res, next) => {
    try {
      const limit = parseInt(req.query.limit) || 5;
      const data = dashboardService.getTopCategories(limit);
      res.json({ success: true, data: { categories: data } });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
