const store = require('../config/database');

// All aggregation logic is in the Store class itself.
// This service acts as a thin facade for the route layer.

function getOverview(filters = {}) {
  return store.getOverview(filters);
}

function getCategoryBreakdown(filters = {}) {
  return store.getCategoryBreakdown(filters);
}

function getMonthlyTrends(filters = {}) {
  return store.getMonthlyTrends(filters);
}

function getWeeklyTrends(weeks = 12) {
  return store.getWeeklyTrends(weeks);
}

function getRecentActivity(limit = 10) {
  return store.getRecentActivity(limit);
}

function getTopCategories(limit = 5) {
  return store.getTopCategories(limit);
}

module.exports = {
  getOverview,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
  getTopCategories,
};
