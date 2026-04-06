const { v4: uuidv4 } = require('uuid');
const store = require('../config/database');

function createRecord({ userId, amount, type, category, date, description }) {
  const now = new Date().toISOString();

  const record = {
    id: uuidv4(),
    user_id: userId,
    amount,
    type,
    category,
    date,
    description: description || null,
    is_deleted: false,
    created_at: now,
    updated_at: now,
  };

  store.createRecord(record);

  // Attach creator name
  const user = store.findUserById(userId);
  return { ...record, created_by: user ? user.name : 'Unknown' };
}

function getRecordById(id) {
  const record = store.findRecordById(id);

  if (!record) {
    const err = new Error('Record not found.');
    err.status = 404;
    throw err;
  }

  const user = store.findUserById(record.user_id);
  return { ...record, created_by: user ? user.name : 'Unknown' };
}

function getAllRecords(filters = {}, pagination = {}) {
  return store.queryRecords(filters, pagination);
}

function updateRecord(id, updates) {
  const record = store.findRecordById(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.status = 404;
    throw err;
  }

  const allowed = {};
  if (updates.amount !== undefined)      allowed.amount      = updates.amount;
  if (updates.type !== undefined)        allowed.type        = updates.type;
  if (updates.category !== undefined)    allowed.category    = updates.category;
  if (updates.date !== undefined)        allowed.date        = updates.date;
  if (updates.description !== undefined) allowed.description = updates.description;

  if (Object.keys(allowed).length === 0) {
    const err = new Error('No valid fields to update.');
    err.status = 400;
    throw err;
  }

  const updated = store.updateRecord(id, allowed);
  const user = store.findUserById(updated.user_id);
  return { ...updated, created_by: user ? user.name : 'Unknown' };
}

function deleteRecord(id) {
  const record = store.findRecordById(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.status = 404;
    throw err;
  }

  store.softDeleteRecord(id);
  return { message: 'Record deleted successfully.' };
}

module.exports = {
  createRecord,
  getRecordById,
  getAllRecords,
  updateRecord,
  deleteRecord,
};
