const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const SavingsGoal = require('../models/SavingsGoal');

router.get('/', auth, async (req, res) => {
  try {
    const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ goals });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const targetAmount = parseFloat(req.body.targetAmount);
    const currentAmount = Math.max(0, parseFloat(req.body.currentAmount) || 0);
    if (!title) return res.status(400).json({ message: 'Goal title is required' });
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      return res.status(400).json({ message: 'Target amount must be greater than 0' });
    }

    const goal = new SavingsGoal({
      userId: req.user._id,
      title,
      targetAmount,
      currentAmount,
      emoji: req.body.emoji || '🎯',
      color: req.body.color || '#00C9B7',
      targetDate: req.body.targetDate ? new Date(req.body.targetDate) : undefined,
      completed: currentAmount >= targetAmount,
    });
    await goal.save();
    res.status(201).json({ goal });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const existing = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Goal not found' });

    const updates = {};
    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return res.status(400).json({ message: 'Goal title cannot be empty' });
      updates.title = title;
    }
    if (req.body.targetAmount !== undefined) {
      const targetAmount = parseFloat(req.body.targetAmount);
      if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
        return res.status(400).json({ message: 'Target amount must be greater than 0' });
      }
      updates.targetAmount = targetAmount;
    }
    if (req.body.currentAmount !== undefined) {
      const currentAmount = parseFloat(req.body.currentAmount);
      if (!Number.isFinite(currentAmount) || currentAmount < 0) {
        return res.status(400).json({ message: 'Current amount cannot be negative' });
      }
      updates.currentAmount = currentAmount;
    }
    if (req.body.emoji !== undefined) updates.emoji = req.body.emoji;
    if (req.body.color !== undefined) updates.color = req.body.color;

    const finalCurrent = updates.currentAmount !== undefined ? updates.currentAmount : existing.currentAmount;
    const finalTarget = updates.targetAmount !== undefined ? updates.targetAmount : existing.targetAmount;
    updates.completed = finalCurrent >= finalTarget;

    const goal = await SavingsGoal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { returnDocument: 'after' }
    );
    res.json({ goal });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const deleted = await SavingsGoal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Goal not found' });
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
