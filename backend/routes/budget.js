const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Budget = require('../models/Budget');

const BUDGET_CATEGORIES = [
  'rent', 'groceries', 'food', 'transportation', 'travel', 'utilities',
  'shopping', 'entertainment', 'subscriptions', 'healthcare',
  'friends', 'gifts', 'other',
];

router.get('/current', auth, async (req, res) => {
  try {
    const now = new Date();
    let budget = await Budget.findOne({ userId: req.user._id, month: now.getMonth() + 1, year: now.getFullYear() });
    if (!budget) {
      budget = new Budget({ userId: req.user._id, month: now.getMonth() + 1, year: now.getFullYear() });
      await budget.save();
    }
    res.json({ budget });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/current', auth, async (req, res) => {
  try {
    const now = new Date();
    const updates = {};

    if (req.body.categories && typeof req.body.categories === 'object') {
      const cleanCategories = {};
      for (const key of BUDGET_CATEGORIES) {
        const val = parseFloat(req.body.categories[key]);
        cleanCategories[key] = Number.isFinite(val) && val >= 0 ? val : 0;
      }
      updates.categories = cleanCategories;
    }

    if (req.body.totalBudget !== undefined) {
      const val = parseFloat(req.body.totalBudget);
      updates.totalBudget = Number.isFinite(val) && val >= 0 ? val : 0;
    }

    // If user set category budgets but left total at 0, keep total synced to category sum
    if (updates.categories && (!updates.totalBudget || updates.totalBudget === 0)) {
      const catSum = Object.values(updates.categories).reduce((s, v) => s + v, 0);
      if (catSum > 0) updates.totalBudget = catSum;
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month: now.getMonth() + 1, year: now.getFullYear() },
      { $set: updates },
      { returnDocument: 'after', upsert: true }
    );
    res.json({ budget });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
