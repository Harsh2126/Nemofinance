const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const createQpdfModule = require('@neslinesli93/qpdf-wasm');

const QPDF_WASM_PATH = path.join(path.dirname(require.resolve('@neslinesli93/qpdf-wasm')), 'qpdf.wasm');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const ALLOWED_CATEGORIES = new Set([
  'rent', 'groceries', 'food', 'transportation', 'travel', 'utilities',
  'shopping', 'entertainment', 'subscriptions', 'healthcare',
  'friends', 'gifts', 'income', 'other',
]);

function normalizeCategory(raw, type) {
  if (type === 'income') return 'income';
  const cat = String(raw || 'other').toLowerCase().trim();
  if (ALLOWED_CATEGORIES.has(cat)) return cat;
  if (/food|dining|restaurant|cafe|coffee|bakery|fast food|takeaway|takeout|meal/.test(cat)) return 'food';
  if (/grocery|groceries|supermarket|mart/.test(cat)) return 'groceries';
  if (/trip|vacation|holiday|flight|hotel|airbnb|booking|irctc|makemytrip|goibibo|tour|travel/.test(cat)) return 'travel';
  if (/friend|family|peer|p2p|lend|lent|udhaar|split|transfer|personal/.test(cat)) return 'friends';
  if (/gift|donat|charity|festival|wedding|birthday/.test(cat)) return 'gifts';
  if (/health|medical|pharmacy|hospital|doctor|clinic|medicine/.test(cat)) return 'healthcare';
  if (/shop|retail|apparel|clothes|fashion/.test(cat)) return 'shopping';
  if (/transport|commute|fuel|petrol|diesel|cab|taxi|uber|ola|metro|rail|bus|toll|parking/.test(cat)) return 'transportation';
  if (/utilit|electric|water|gas|internet|broadband|wifi|mobile|bill|recharge/.test(cat)) return 'utilities';
  if (/subscri|streaming|membership/.test(cat)) return 'subscriptions';
  if (/entertain|movie|cinema|gaming|concert/.test(cat)) return 'entertainment';
  if (/rent|housing|lease/.test(cat)) return 'rent';
  return 'other';
}

function isEncryptedPDF(pdfBuffer) {
  // Look for PDF encryption dictionary reference (e.g. "/Encrypt 12 0 R")
  const content = pdfBuffer.toString('latin1');
  return /\/Encrypt\s+\d+\s+\d+\s+R/.test(content);
}

async function decryptPDF(pdfBuffer, password = '') {
  const inputPath = '/input.pdf';
  const outputPath = '/output.pdf';
  let stderrOutput = '';

  const qpdf = await createQpdfModule({
    locateFile: () => QPDF_WASM_PATH,
    noInitialRun: true,
    print: () => {},
    printErr: (line) => {
      stderrOutput += `${line}\n`;
    },
  });

  try {
    qpdf.FS.writeFile(inputPath, new Uint8Array(pdfBuffer));
    const exitCode = qpdf.callMain([
      `--password=${password}`,
      '--decrypt',
      inputPath,
      outputPath,
    ]);

    // qpdf exits with 0 on success and 3 on success with warnings
    if (exitCode === 0 || exitCode === 3) {
      const decryptedBytes = qpdf.FS.readFile(outputPath);
      if (decryptedBytes && decryptedBytes.length > 0) {
        return { success: true, buffer: Buffer.from(decryptedBytes) };
      }
    }

    const isPasswordError =
      exitCode === 2 &&
      (isEncryptedPDF(pdfBuffer) || /invalid password|password/i.test(stderrOutput));
    return {
      success: false,
      isPasswordError,
      error: stderrOutput.trim() || `qpdf exited with code ${exitCode}`,
    };
  } finally {
    try { qpdf.FS.unlink(inputPath); } catch {}
    try { qpdf.FS.unlink(outputPath); } catch {}
  }
}

function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.abs(value) : 0;
  if (typeof value === 'string') {
    const num = parseFloat(value.replace(/[^0-9.-]/g, ''));
    return Number.isFinite(num) ? Math.abs(num) : 0;
  }
  return 0;
}

async function analyzeStatementWithGemini(pdfBuffer) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured');
    err.status = 500;
    throw err;
  }

  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const base64PDF = pdfBuffer.toString('base64');

  const prompt = `You are a financial data extraction expert. Analyze this bank statement PDF and extract ALL transactions.

Return ONLY a valid JSON array. No explanation, no markdown, no code blocks - just the raw JSON array starting with [ and ending with ].

Each transaction object must have exactly these fields:
- "date": "YYYY-MM-DD" format
- "description": merchant or payee name (max 80 chars, clean readable name)
- "amount": positive number (no currency symbols, no commas)
- "type": "income" or "expense"
- "category": one of exactly: rent, groceries, food, transportation, travel, utilities, shopping, entertainment, subscriptions, healthcare, friends, gifts, income, other

Category hints (use the closest match):
- food: restaurants, cafes, bakeries, Swiggy, Zomato, Uber Eats, Deliveroo, DoorDash, McDonald's, KFC, Starbucks, dining out, food delivery
- groceries: supermarkets, kirana/provision stores, Blinkit, Zepto, BigBasket, Instamart, DMart, Tesco, Sainsbury's, Walmart
- shopping: Amazon, Flipkart, Myntra, Ajio, retail/clothing/electronics stores
- healthcare: hospitals, clinics, doctors, labs, pharmacies, Apollo, 1mg, PharmEasy, Boots, medicines
- transportation: daily commute — Uber, Ola, Rapido, fuel/petrol/diesel, metro, local bus, tolls, parking
- travel: trips, vacations, flights, IndiGo, Air India, trains/IRCTC, hotels, OYO, Airbnb, Booking.com, MakeMyTrip, Goibibo, Agoda
- utilities: electricity, water, gas, broadband/WiFi, mobile recharge, phone bills
- subscriptions: Netflix, Spotify, Prime, Hotstar, YouTube, Apple/Google recurring plans, gym memberships
- entertainment: movies, cinemas, events, games, clubs, outings
- rent: house/flat rent, PG/hostel rent, lease payments
- friends: debit transfers to individuals (friends/family), UPI/IMPS/NEFT sent to a person's name, lending money, bill splits
- gifts: gifts, birthday/wedding presents, festivals, charity/donations
- income: salary, deposits, refunds, cashback, interest, money received from friends/family (credits)

Rules:
- Credits / salary / deposits / refunds / cashback / interest = type "income", category "income"
- Debits / withdrawals / purchases / payments = type "expense"
- Skip rows that are just balances, headers, totals, or account info
- Current year is ${new Date().getFullYear()}
- Extract every single transaction you can find
- If amount has Indian format like 1,00,000 treat as 100000`;

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: 'application/pdf',
        data: base64PDF,
      },
    },
    prompt,
  ]);

  let response = result.response.text().trim();

  // Strip any markdown code fences if returned
  response = response.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();

  // Extract JSON array
  const start = response.indexOf('[');
  const end = response.lastIndexOf(']');
  if (start === -1 || end === -1 || end < start) {
    console.error('Gemini raw response:', response.substring(0, 500));
    throw new Error('Could not parse Gemini response as JSON');
  }

  return JSON.parse(response.substring(start, end + 1));
}

router.post('/upload', auth, upload.single('statement'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const password = typeof req.body.password === 'string' ? req.body.password : '';
    let pdfBuffer = req.file.buffer;

    const tryDecrypt = async () => {
      const dec = await decryptPDF(req.file.buffer, password);
      if (dec.success) {
        pdfBuffer = dec.buffer;
        console.log('PDF decrypted successfully, size:', pdfBuffer.length, 'bytes');
        return null;
      }
      if (dec.isPasswordError) {
        return res.status(401).json({
          message: password
            ? 'Incorrect password. Please try again.'
            : 'This PDF is password protected. Please enter the password to unlock it.',
          requiresPassword: true,
        });
      }
      return res.status(422).json({
        message: 'Could not unlock this PDF. Please verify it is a valid PDF file.',
      });
    };

    if (isEncryptedPDF(pdfBuffer) || password.length > 0) {
      const earlyResponse = await tryDecrypt();
      if (earlyResponse) return earlyResponse;
    }

    console.log(`Analyzing PDF with Gemini (${GEMINI_MODEL}), size: ${pdfBuffer.length} bytes`);

    let transactions = [];
    let analyzed = false;
    let lastAiErr = null;
    try {
      transactions = await analyzeStatementWithGemini(pdfBuffer);
      analyzed = true;
      console.log('Gemini extracted:', Array.isArray(transactions) ? transactions.length : 0, 'transactions');
    } catch (aiErr) {
      lastAiErr = aiErr;
      // Fallback for encrypted PDFs with compressed xref streams where /Encrypt wasn't matched as plain text
      if (!password && pdfBuffer === req.file.buffer && /document has no pages|invalid|encrypt|password/i.test(aiErr.message || '')) {
        const checkDec = await decryptPDF(req.file.buffer, '');
        if (!checkDec.success && checkDec.isPasswordError) {
          return res.status(401).json({
            message: 'This PDF is password protected. Please enter the password to unlock it.',
            requiresPassword: true,
          });
        }
        if (checkDec.success) {
          try {
            transactions = await analyzeStatementWithGemini(checkDec.buffer);
            analyzed = true;
            console.log('Gemini extracted after decrypt:', Array.isArray(transactions) ? transactions.length : 0, 'transactions');
          } catch (retryErr) {
            lastAiErr = retryErr;
          }
        }
      }
    }

    if (!analyzed) {
      console.error('Gemini PDF analysis error:', lastAiErr?.status || '', lastAiErr?.message);
      if (lastAiErr?.status === 404) {
        return res.status(500).json({ message: `Gemini model "${GEMINI_MODEL}" not found or unavailable.` });
      }
      if (lastAiErr?.status === 401 || lastAiErr?.status === 403 || lastAiErr?.message?.includes('API_KEY') || lastAiErr?.message?.includes('API key')) {
        return res.status(500).json({ message: 'Gemini API key error. Please check server configuration.' });
      }
      if (lastAiErr?.status === 429) {
        return res.status(429).json({ message: 'Gemini rate limit or quota exceeded. Please try again shortly.' });
      }
      return res.status(422).json({
        message: 'Could not analyze statement. Please ensure it is a clear, valid PDF and try again.',
        error: process.env.NODE_ENV === 'development' ? lastAiErr?.message : undefined,
      });
    }

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return res.json({
        transactions: [],
        summary: { total: 0, income: 0, expenses: 0, balance: 0, byCategory: {} },
        message: 'No transactions found in this statement.',
      });
    }

    // Clean, normalize, and save
    const cleaned = transactions
      .filter(t => t && t.description && t.type)
      .map(t => {
        const type = String(t.type).toLowerCase() === 'income' ? 'income' : 'expense';
        const category = normalizeCategory(t.category, type);
        const parsedDate = new Date(t.date);
        return {
          userId: req.user._id,
          date: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
          description: String(t.description).substring(0, 100),
          amount: parseAmount(t.amount),
          type,
          category,
          source: 'bank_statement',
        };
      })
      .filter(t => t.amount > 0);

    if (cleaned.length === 0) {
      return res.json({
        transactions: [],
        summary: { total: 0, income: 0, expenses: 0, balance: 0, byCategory: {} },
        message: 'No valid transactions could be extracted.',
      });
    }

    const saved = await Transaction.insertMany(cleaned);
    const income = saved.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = saved.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const byCategory = {};
    saved.filter(t => t.type === 'expense').forEach(t => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    });

    res.json({
      transactions: saved,
      summary: { total: saved.length, income, expenses, balance: income - expenses, byCategory },
    });

  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: 'Server error: ' + err.message });
  }
});

module.exports = router;
