export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸', locale: 'en-US' },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧', locale: 'en-GB' },
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺', locale: 'en-IE' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', flag: '🇦🇪', locale: 'en-AE' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', flag: '🇨🇦', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺', locale: 'en-AU' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵', locale: 'ja-JP' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬', locale: 'en-SG' },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', flag: '🇸🇦', locale: 'en-SA' },
];

export const DEFAULT_CURRENCY = 'GBP';

export const getCurrencyByCode = (code) => {
  if (!code) return CURRENCIES.find(c => c.code === DEFAULT_CURRENCY);
  const upper = String(code).trim().toUpperCase();
  return CURRENCIES.find(c => c.code === upper) || CURRENCIES.find(c => c.code === DEFAULT_CURRENCY);
};

export const getCurrencySymbol = (code) => {
  return getCurrencyByCode(code).symbol.trim();
};

export const formatCurrency = (amount, currency = DEFAULT_CURRENCY) => {
  const match = CURRENCIES.find(c => c.code === String(currency).toUpperCase() || c.symbol.trim() === String(currency).trim());
  const symbol = match ? match.symbol : (currency || '£');
  const locale = match ? match.locale : 'en-GB';
  const decimals = match?.code === 'JPY' ? 0 : 2;
  if (amount === null || amount === undefined || isNaN(amount)) {
    return `${symbol}${(0).toFixed(decimals)}`;
  }
  return `${symbol}${Math.abs(amount).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
};

export const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatShortDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

export const getMonthName = (month, year) => {
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

export const getCategoryIcon = (category) => {
  const icons = {
    rent: 'home', groceries: 'cart', food: 'restaurant', transportation: 'car', travel: 'airplane', utilities: 'flash',
    shopping: 'bag', entertainment: 'game-controller', subscriptions: 'repeat',
    healthcare: 'medical', friends: 'people', gifts: 'gift', other: 'ellipsis-horizontal', income: 'trending-up',
  };
  return icons[category] || 'ellipsis-horizontal';
};

export const getCategoryEmoji = (category) => {
  const emojis = {
    rent: '🏠', groceries: '🛒', food: '🍔', transportation: '🚗', travel: '✈️', utilities: '⚡',
    shopping: '🛍️', entertainment: '🎮', subscriptions: '📱',
    healthcare: '💊', friends: '👥', gifts: '🎁', other: '📦', income: '💰',
  };
  return emojis[category] || '📦';
};

export const CATEGORIES = ['rent', 'groceries', 'food', 'transportation', 'travel', 'utilities', 'shopping', 'entertainment', 'subscriptions', 'healthcare', 'friends', 'gifts', 'other'];
export const INCOME_SOURCES = ['Salary', 'Freelance', 'Business', 'Investment', 'Rental', 'Benefits', 'Other'];
export const PAY_FREQUENCIES = ['Weekly', 'Bi-weekly', 'Monthly', 'Annually'];
export const EMPLOYMENT_STATUSES = ['Employed', 'Self-employed', 'Freelancer', 'Student', 'Unemployed', 'Retired'];
export const FINANCIAL_GOALS = ['Build savings', 'Reduce spending', 'Manage expenses', 'Reduce debt', 'Save for purchase', 'Improve financial wellness'];
export const FINANCIAL_CHALLENGES = ['Difficulty saving', 'Overspending', 'Paycheck allocation', 'Managing expenses', 'No financial plan'];
