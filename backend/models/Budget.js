const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  totalBudget: { type: Number, default: 0 },
  categories: {
    rent: { type: Number, default: 0 },
    groceries: { type: Number, default: 0 },
    food: { type: Number, default: 0 },
    transportation: { type: Number, default: 0 },
    travel: { type: Number, default: 0 },
    utilities: { type: Number, default: 0 },
    shopping: { type: Number, default: 0 },
    entertainment: { type: Number, default: 0 },
    subscriptions: { type: Number, default: 0 },
    healthcare: { type: Number, default: 0 },
    friends: { type: Number, default: 0 },
    gifts: { type: Number, default: 0 },
    other: { type: Number, default: 0 },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Budget', budgetSchema);
