const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const SavingsGoal = require('../models/SavingsGoal');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const CURRENCY_SYMBOLS = {
  INR: '₹', USD: '$', GBP: '£', EUR: '€', AED: 'AED ',
  CAD: 'C$', AUD: 'A$', JPY: '¥', SGD: 'S$', SAR: 'SAR ',
};

async function buildFinancialContext(user) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const [monthTxs, allTxs, recentTxs, budget, goals] = await Promise.all([
    Transaction.find({ userId: user._id, date: { $gte: start, $lte: end } }).sort({ date: -1, createdAt: -1 }),
    Transaction.find({ userId: user._id }),
    Transaction.find({ userId: user._id }).sort({ date: -1, createdAt: -1 }).limit(10),
    Budget.findOne({ userId: user._id, month: now.getMonth() + 1, year: now.getFullYear() }),
    SavingsGoal.find({ userId: user._id }),
  ]);
  const income = monthTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = monthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const byCategory = {};
  monthTxs.filter(t => t.type === 'expense').forEach(t => { byCategory[t.category] = (byCategory[t.category] || 0) + t.amount; });
  const allIncome = allTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const allExpenses = allTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const p = user.profile || {};
  const currencyCode = (user.currency || 'GBP').toUpperCase();
  const sym = CURRENCY_SYMBOLS[currencyCode] || '£';
  const budgetCats = budget?.categories ? Object.entries(budget.categories).filter(([, v]) => v > 0).map(([k, v]) => `${k}: ${sym}${v}`).join(', ') : '';
  const goalsText = goals.length > 0 ? goals.map(g => `${g.title}: ${sym}${g.currentAmount}/${sym}${g.targetAmount}${g.completed ? ' (completed)' : ''}`).join(', ') : 'None';

  return `You are Nemo, a friendly and intelligent personal finance AI companion. You are warm, encouraging, and speak in simple, clear language. Never invent financial figures not provided. Keep responses concise (2-4 sentences max unless detail is needed). Always use the user's preferred currency (${currencyCode} / ${sym.trim()}).

USER PROFILE:
- Name: ${user.name}
- Preferred Currency: ${currencyCode} (${sym.trim()})
- Age: ${p.age || 'Not provided'}
- Employment: ${p.employmentStatus || 'Not provided'}
- Monthly Income (profile): ${sym}${p.monthlyIncome || 0}
- Pay Frequency: ${p.payFrequency || 'Not provided'}
- Current Savings: ${sym}${p.savings || 0}
- Existing Debt: ${sym}${p.existingDebt || 0}
- Monthly Debt Repayments: ${sym}${p.monthlyDebtRepayments || 0}
- Financial Goals: ${(p.financialGoals || []).join(', ') || 'Not set'}
- Financial Challenges: ${(p.financialChallenges || []).join(', ') || 'Not set'}

PROFILE EXPENSES:
${Object.entries(p.expenses || {}).map(([k, v]) => `- ${k}: ${sym}${v}`).join('\n')}

CURRENT BUDGET:
- Total Monthly Budget: ${sym}${budget?.totalBudget || 0}
- Category Budgets: ${budgetCats || 'None set'}

SAVINGS GOALS:
- ${goalsText}

THIS MONTH'S TRANSACTIONS (${monthTxs.length} entries):
- Total Income: ${sym}${income.toFixed(2)}
- Total Expenses: ${sym}${expenses.toFixed(2)}
- Available Balance: ${sym}${(income - expenses).toFixed(2)}
- Expenses by Category: ${Object.entries(byCategory).map(([k, v]) => `${k}: ${sym}${v.toFixed(2)}`).join(', ') || 'None recorded'}

ALL-TIME TRANSACTIONS (${allTxs.length} entries):
- Total Income: ${sym}${allIncome.toFixed(2)}
- Total Expenses: ${sym}${allExpenses.toFixed(2)}
- Net Balance: ${sym}${(allIncome - allExpenses).toFixed(2)}

Recent transactions: ${recentTxs.map(t => `${t.description} (${t.type}: ${sym}${t.amount})`).join(', ') || 'None'}`;
}

router.get('/', auth, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id }).sort({ updatedAt: -1 }).select('-messages');
    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const conv = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    res.json({ conversation: conv });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    const { conversationId } = req.body;
    if (!message) return res.status(400).json({ message: 'Message cannot be empty' });
    let conv;
    if (conversationId) {
      conv = await Conversation.findOne({ _id: conversationId, userId: req.user._id });
    }
    if (!conv) {
      conv = new Conversation({ userId: req.user._id, title: message.substring(0, 50), messages: [] });
    }

    conv.messages.push({ role: 'user', content: message });

    const systemPrompt = await buildFinancialContext(req.user);

    // Build chat history for Gemini (exclude last user message, ensure history starts with 'user')
    const rawHistory = conv.messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const firstUserIndex = rawHistory.findIndex(m => m.role === 'user');
    const history = firstUserIndex === -1 ? [] : rawHistory.slice(firstUserIndex);

    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: systemPrompt,
    });
    const chat = model.startChat({ history });

    const result = await chat.sendMessage(message);
    const reply = result.response.text();

    conv.messages.push({ role: 'assistant', content: reply });
    conv.updatedAt = new Date();
    await conv.save();

    res.json({ reply, conversationId: conv._id, title: conv.title });
  } catch (err) {
    console.error('Gemini error:', err.message);
    if (err.message?.includes('API_KEY') || err.message?.includes('API key')) {
      return res.status(500).json({ message: 'AI service configuration error. Please check Gemini API key.' });
    }
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
