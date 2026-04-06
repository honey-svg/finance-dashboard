const fs = require('fs');
const path = require('path');

class Store {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { users: [], records: [] };
    this._load();
  }

  _load() {
    try {
      if (this.filePath && fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.data = JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[Store] Could not load data file, starting fresh:', err.message);
    }
  }

  _save() {
    if (!this.filePath) return; // In-memory only (tests)
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error('[Store] Failed to save:', err.message);
    }
  }

  findUserByEmail(email) {
    return this.data.users.find((u) => u.email === email) || null;
  }

  findUserById(id) {
    return this.data.users.find((u) => u.id === id) || null;
  }

  getAllUsers() {
    return this.data.users.map(({ password, ...user }) => user);
  }

  createUser(user) {
    this.data.users.push(user);
    this._save();
    return user;
  }

  updateUser(id, updates) {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.data.users[idx] = { ...this.data.users[idx], ...updates, updated_at: new Date().toISOString() };
    this._save();
    return this.data.users[idx];
  }

  deleteUser(id) {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    this.data.users.splice(idx, 1);
    // Also remove their records
    this.data.records = this.data.records.filter((r) => r.user_id !== id);
    this._save();
    return true;
  }

  createRecord(record) {
    this.data.records.push(record);
    this._save();
    return record;
  }

  findRecordById(id) {
    return this.data.records.find((r) => r.id === id && !r.is_deleted) || null;
  }

  queryRecords(filters = {}, pagination = {}) {
    let results = this.data.records.filter((r) => !r.is_deleted);

    // Apply filters
    if (filters.type)      results = results.filter((r) => r.type === filters.type);
    if (filters.category)  results = results.filter((r) => r.category === filters.category);
    if (filters.startDate) results = results.filter((r) => r.date >= filters.startDate);
    if (filters.endDate)   results = results.filter((r) => r.date <= filters.endDate);
    if (filters.minAmount !== undefined) results = results.filter((r) => r.amount >= filters.minAmount);
    if (filters.maxAmount !== undefined) results = results.filter((r) => r.amount <= filters.maxAmount);
    if (filters.search) {
      const term = filters.search.toLowerCase();
      results = results.filter(
        (r) =>
          (r.description && r.description.toLowerCase().includes(term)) ||
          r.category.toLowerCase().includes(term)
      );
    }

    // Sorting
    const allowedSort = ['date', 'amount', 'type', 'category', 'created_at'];
    const sortBy = allowedSort.includes(pagination.sortBy) ? pagination.sortBy : 'date';
    const sortOrder = pagination.sortOrder === 'asc' ? 1 : -1;

    results.sort((a, b) => {
      if (a[sortBy] < b[sortBy]) return -1 * sortOrder;
      if (a[sortBy] > b[sortBy]) return 1 * sortOrder;
      return 0;
    });

    // Pagination
    const total = results.length;
    const page  = Math.max(1, parseInt(pagination.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit) || 20));
    const offset = (page - 1) * limit;

    const paged = results.slice(offset, offset + limit);

    // Attach creator name
    const enriched = paged.map((r) => {
      const user = this.findUserById(r.user_id);
      return { ...r, created_by: user ? user.name : 'Unknown' };
    });

    return {
      records: enriched,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  updateRecord(id, updates) {
    const idx = this.data.records.findIndex((r) => r.id === id && !r.is_deleted);
    if (idx === -1) return null;
    this.data.records[idx] = { ...this.data.records[idx], ...updates, updated_at: new Date().toISOString() };
    this._save();
    return this.data.records[idx];
  }

  softDeleteRecord(id) {
    const idx = this.data.records.findIndex((r) => r.id === id && !r.is_deleted);
    if (idx === -1) return false;
    this.data.records[idx].is_deleted = true;
    this.data.records[idx].updated_at = new Date().toISOString();
    this._save();
    return true;
  }

  getActiveRecords(filters = {}) {
    let records = this.data.records.filter((r) => !r.is_deleted);
    if (filters.startDate) records = records.filter((r) => r.date >= filters.startDate);
    if (filters.endDate)   records = records.filter((r) => r.date <= filters.endDate);
    return records;
  }

  getOverview(filters = {}) {
    const records = this.getActiveRecords(filters);
    const totalIncome   = records.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const totalExpenses = records.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0);

    return {
      totalIncome:   Math.round(totalIncome * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      netBalance:    Math.round((totalIncome - totalExpenses) * 100) / 100,
      totalRecords:  records.length,
    };
  }

  getCategoryBreakdown(filters = {}) {
    const records = this.getActiveRecords(filters);
    const map = {};

    for (const r of records) {
      const key = `${r.category}|${r.type}`;
      if (!map[key]) map[key] = { category: r.category, type: r.type, total: 0, count: 0 };
      map[key].total += r.amount;
      map[key].count++;
    }

    return Object.values(map)
      .map((e) => ({ ...e, total: Math.round(e.total * 100) / 100 }))
      .sort((a, b) => b.total - a.total);
  }

  getMonthlyTrends(filters = {}) {
    const records = this.getActiveRecords(filters);
    const map = {};

    for (const r of records) {
      const month = r.date.slice(0, 7); // YYYY-MM
      if (!map[month]) map[month] = { month, income: 0, expenses: 0, records: 0 };
      if (r.type === 'income')  map[month].income += r.amount;
      if (r.type === 'expense') map[month].expenses += r.amount;
      map[month].records++;
    }

    return Object.values(map)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => ({
        ...m,
        income:   Math.round(m.income * 100) / 100,
        expenses: Math.round(m.expenses * 100) / 100,
        net:      Math.round((m.income - m.expenses) * 100) / 100,
      }));
  }

  getWeeklyTrends(weeks = 12) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const records = this.data.records.filter((r) => !r.is_deleted && r.date >= cutoffStr);
    const map = {};

    for (const r of records) {
      const d = new Date(r.date);
      const week = getISOWeek(d);
      if (!map[week]) map[week] = { week, income: 0, expenses: 0, records: 0 };
      if (r.type === 'income')  map[week].income += r.amount;
      if (r.type === 'expense') map[week].expenses += r.amount;
      map[week].records++;
    }

    return Object.values(map)
      .sort((a, b) => a.week.localeCompare(b.week))
      .map((w) => ({
        ...w,
        income:   Math.round(w.income * 100) / 100,
        expenses: Math.round(w.expenses * 100) / 100,
        net:      Math.round((w.income - w.expenses) * 100) / 100,
      }));
  }

  getRecentActivity(limit = 10) {
    const records = this.data.records
      .filter((r) => !r.is_deleted)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);

    return records.map((r) => {
      const user = this.findUserById(r.user_id);
      return { ...r, created_by: user ? user.name : 'Unknown' };
    });
  }

  getTopCategories(limit = 5) {
    const records = this.data.records.filter((r) => !r.is_deleted && r.type === 'expense');
    const map = {};

    for (const r of records) {
      if (!map[r.category]) map[r.category] = { category: r.category, total: 0, count: 0 };
      map[r.category].total += r.amount;
      map[r.category].count++;
    }

    return Object.values(map)
      .map((e) => ({ ...e, total: Math.round(e.total * 100) / 100 }))
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  }

  reset() {
    this.data = { users: [], records: [] };
  }
}

function getISOWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

const dbPath = process.env.NODE_ENV === 'test'
  ? null  // In-memory for tests
  : path.resolve(process.env.DB_PATH || './data/store.json');

const store = new Store(dbPath);

module.exports = store;
