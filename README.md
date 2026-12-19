# 🐠 Nemo Finance - AI Personal Finance Companion

A beautiful, intelligent mobile app that helps people understand their money, manage monthly finances, and make better financial decisions with an AI companion.

## Tech Stack

- **Frontend**: React Native + Expo
- **Backend**: Node.js + Express
- **Database**: MongoDB (Atlas)
- **AI**: OpenAI GPT-4o-mini
- **Auth**: JWT

---

## Setup Instructions

### 1. MongoDB Atlas Setup

1. Go to [mongodb.com/atlas](https://mongodb.com/atlas) and create a free cluster
2. Create a database user with read/write permissions
3. Get your connection string: `mongodb+srv://<user>:<password>@cluster0.mongodb.net/nemo-finance`
4. Whitelist your IP address (or use `0.0.0.0/0` for development)

### 2. OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Create an API key
3. Add billing (GPT-4o-mini is very cheap ~$0.15/1M tokens)

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and OpenAI key
npm install
npm run dev
```

The backend runs on `http://localhost:5000`

### 4. Frontend Setup

```bash
# In root directory
npm install

# Update src/services/api.js with your backend IP
# Change API_URL to your machine's local IP (e.g., http://192.168.1.100:5000/api)
# Find your IP: ipconfig (Windows) or ifconfig (Mac/Linux)

npx expo start
```

### 5. Running on Device

- Install **Expo Go** on your phone
- Scan the QR code from `npx expo start`
- Make sure your phone and computer are on the same WiFi network

---

## Environment Variables (backend/.env)

```
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/nemo-finance
JWT_SECRET=your_super_secret_key_here
OPENAI_API_KEY=sk-your-openai-key-here
NODE_ENV=development
```

---

## Features

- ✅ Splash screen with animated Nemo character
- ✅ App onboarding slides
- ✅ User authentication (register/login)
- ✅ 6-step financial onboarding
- ✅ Bank statement PDF upload & parsing
- ✅ Financial dashboard with charts
- ✅ Income & expense management
- ✅ Budget tracking by category
- ✅ Savings goals with progress
- ✅ AI chat with Nemo (GPT-4o-mini)
- ✅ Conversation history
- ✅ User settings & notifications
- ✅ Dark theme throughout

---

## Building APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build APK for Android
eas build --platform android --profile preview
```

---

## Project Structure

```
nemo-finance/
├── src/
│   ├── screens/          # All app screens
│   ├── components/       # Reusable components (NemoFace, etc.)
│   ├── navigation/       # React Navigation setup
│   ├── context/          # Auth & Finance state management
│   ├── services/         # API service
│   └── utils/            # Theme, helpers
├── backend/
│   ├── models/           # MongoDB schemas
│   ├── routes/           # Express API routes
│   ├── middleware/        # Auth middleware
│   └── server.js         # Entry point
└── App.js
```
