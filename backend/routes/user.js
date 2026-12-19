const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const SavingsGoal = require('../models/SavingsGoal');
const Conversation = require('../models/Conversation');

const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'GBP', 'EUR', 'AED', 'CAD', 'AUD', 'JPY', 'SGD', 'SAR']);

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    currency: user.currency || 'GBP',
    profile: user.profile,
    notificationPreferences: user.notificationPreferences,
  };
}

router.get('/me', auth, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

router.put('/profile', auth, async (req, res) => {
  try {
    const incoming = req.body.profile;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ message: 'Invalid profile data' });
    }

    const existingProfile = req.user.profile?.toObject ? req.user.profile.toObject() : (req.user.profile || {});
    const existingExpenses = existingProfile.expenses || {};

    const mergedProfile = {
      ...existingProfile,
      ...incoming,
      expenses: {
        ...existingExpenses,
        ...(incoming.expenses && typeof incoming.expenses === 'object' ? incoming.expenses : {}),
      },
    };

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { profile: mergedProfile } },
      { returnDocument: 'after' }
    ).select('-password');

    res.json({ user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/notifications', auth, async (req, res) => {
  try {
    const updates = {};
    if (req.body.notificationPreferences && typeof req.body.notificationPreferences === 'object') {
      updates.notificationPreferences = req.body.notificationPreferences;
    }
    if (req.body.pushToken !== undefined) {
      updates.pushToken = req.body.pushToken;
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after' }
    ).select('-password');
    res.json({ notificationPreferences: user.notificationPreferences });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/update', auth, async (req, res) => {
  try {
    const { name, email, currency } = req.body;
    const updates = {};
    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) return res.status(400).json({ message: 'Name cannot be empty' });
      updates.name = trimmedName;
    }
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!normalizedEmail) return res.status(400).json({ message: 'Email cannot be empty' });
      updates.email = normalizedEmail;
    }
    if (currency !== undefined) {
      const upper = String(currency).trim().toUpperCase();
      if (!ALLOWED_CURRENCIES.has(upper)) {
        return res.status(400).json({ message: 'Unsupported currency code' });
      }
      updates.currency = upper;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after' }
    ).select('-password');

    res.json({ user: serializeUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Email is already in use' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.delete('/account', auth, async (req, res) => {
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      return res.status(400).json({ message: 'Please enter your password to delete your account.' });
    }

    // Re-fetch user with password hash (auth middleware strips password)
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password. Account was not deleted.' });
    }

    await Promise.all([
      Transaction.deleteMany({ userId: user._id }),
      Budget.deleteMany({ userId: user._id }),
      SavingsGoal.deleteMany({ userId: user._id }),
      Conversation.deleteMany({ userId: user._id }),
    ]);
    await User.findByIdAndDelete(user._id);

    res.json({ message: 'Account and all associated data permanently deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
