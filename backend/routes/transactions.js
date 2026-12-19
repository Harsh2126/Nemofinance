const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');

const ALLOWED_CATEGORIES = new Set([
  'rent', 'groceries', 'food', 'transportation', 'travel', 'utilities',
  'shopping', 'entertainment', 'subscriptions', 'healthcare',
  'friends', 'gifts', 'income', 'other',
]);

function normalizeTransactionInput(body, partial = false) {
  const out = {};

  if (!partial || body.description !== undefined) {
    const desc = String(body.description || '').trim().substring(0, 100);
    if (!desc) return { error: 'Description is required' };
    out.description = desc;
  }

  if (!partial || body.amount !== undefined) {
    const amount = typeof body.amount === 'number'
      ? body.amount
      : parseFloat(String(body.amount || '').replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      return { error: 'Amount must be a positive number' };
    }
    out.amount = Math.abs(amount);
  }

  if (!partial || body.type !== undefined) {
    const type = String(body.type || '').toLowerCase();
    if (type !== 'income' && type !== 'expense') {
      return { error: 'Type must be income or expense' };
    }
    out.type = type;
  }

  if (!partial || body.category !== undefined || out.type !== undefined) {
    if (out.type === 'income') {
      out.category = 'income';
    } else if (body.category !== undefined) {
      const cat = String(body.category || 'other').toLowerCase().trim();
      out.category = ALLOWED_CATEGORIES.has(cat) ? cat : 'other';
    } else if (!partial) {
      out.category = 'other';
    }
  }

  if (!partial || body.date !== undefined) {
    const parsedDate = body.date ? new Date(body.date) : new Date();
    out.date = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  }

  return { data: out };
}

function summarizeTransactions(txs) {
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const byCategory = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  });
  return { income, expenses, balance: income - expenses, byCategory, count: txs.length };
}

router.get('/', auth, async (req, res) => {
  try {
    const { month, year, type, category } = req.query;
    const filter = { userId: req.user._id };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 });
    res.json({ transactions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { data, error } = normalizeTransactionInput(req.body, false);
    if (error) return res.status(400).json({ message: error });
    const tx = new Transaction({ userId: req.user._id, ...data, source: 'manual' });
    await tx.save();
    res.status(201).json({ transaction: tx });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { data, error } = normalizeTransactionInput(req.body, true);
    if (error) return res.status(400).json({ message: error });
    const tx = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: data },
      { returnDocument: 'after' }
    );
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ transaction: tx });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const deleted = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/summary', auth, async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const [monthTxs, allTxs] = await Promise.all([
      Transaction.find({ userId: req.user._id, date: { $gte: start, $lte: end } }),
      Transaction.find({ userId: req.user._id }),
    ]);

    const current = summarizeTransactions(monthTxs);
    const allTime = summarizeTransactions(allTxs);
    res.json({ ...current, month, year, allTime });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
