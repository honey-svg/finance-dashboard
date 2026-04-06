const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const store = require('../config/database');

function createUser({ name, email, password, role = 'viewer' }) {
  const existing = store.findUserByEmail(email);
  if (existing) {
    const err = new Error('A user with this email already exists.');
    err.status = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const user = {
    id: uuidv4(),
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    role,
    is_active: true,
    created_at: now,
    updated_at: now,
  };

  store.createUser(user);

  // Return without password
  const { password: _, ...safeUser } = user;
  return safeUser;
}

function authenticateUser(email, password) {
  const user = store.findUserByEmail(email);

  if (!user) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  if (!user.is_active) {
    const err = new Error('Account is deactivated. Contact an administrator.');
    err.status = 403;
    throw err;
  }

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    const err = new Error('Invalid email or password.');
    err.status = 401;
    throw err;
  }

  const { password: _, ...safeUser } = user;
  return safeUser;
}

function getAllUsers() {
  return store.getAllUsers();
}

function getUserById(id) {
  const user = store.findUserById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }
  const { password: _, ...safeUser } = user;
  return safeUser;
}

function updateUserRole(id, role) {
  const user = store.findUserById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }
  const updated = store.updateUser(id, { role });
  const { password: _, ...safeUser } = updated;
  return safeUser;
}

function updateUserStatus(id, isActive) {
  const user = store.findUserById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }
  const updated = store.updateUser(id, { is_active: isActive });
  const { password: _, ...safeUser } = updated;
  return safeUser;
}

function updateUserProfile(id, { name, email }) {
  const user = store.findUserById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }

  // Check email uniqueness if changing
  if (email && email !== user.email) {
    const conflict = store.findUserByEmail(email);
    if (conflict) {
      const err = new Error('Email is already taken by another user.');
      err.status = 409;
      throw err;
    }
  }

  const updates = {};
  if (name) updates.name = name;
  if (email) updates.email = email;

  const updated = store.updateUser(id, updates);
  const { password: _, ...safeUser } = updated;
  return safeUser;
}

function deleteUser(id) {
  const user = store.findUserById(id);
  if (!user) {
    const err = new Error('User not found.');
    err.status = 404;
    throw err;
  }
  store.deleteUser(id);
  return { message: 'User deleted successfully.' };
}

module.exports = {
  createUser,
  authenticateUser,
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  updateUserProfile,
  deleteUser,
};
