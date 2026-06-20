# StudyMate AI

An AI-powered PDF study companion — built with React + Vite, backed by Firebase, and ready for Android & iOS via Capacitor.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| Auth & DB | Firebase Auth + Firestore |
| AI | Groq API (llama-3.1) |
| PDF | pdfjs-dist + react-pdf |
| Mobile | Capacitor v6 |

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
```
Fill in your Firebase and Groq API keys in `.env`.

### 3. Run web development server
```bash
npm run dev
```
Opens at `http://localhost:3000`

---

## Mobile App Setup (Capacitor)

### Add platforms (first time only)
```bash
npx cap add android
npx cap add ios      # Mac + Xcode required
```

### Build and sync
```bash
npm run cap:sync
```

### Open in Android Studio
```bash
npm run cap:android
```

### Open in Xcode (Mac only)
```bash
npm run cap:ios
```

---

## Project Structure

```
studymate-ai/
├── index.html                  # Vite entry (root level)
├── vite.config.js              # Vite configuration
├── capacitor.config.json       # Capacitor / mobile config
├── .env                        # Your secret keys (never commit)
├── .env.example                # Template for keys
├── src/
│   ├── main.jsx                # App entry point
│   ├── App.jsx                 # Routes + auth guard
│   ├── styles/
│   │   ├── globals.css         # Design system & CSS variables
│   │   └── responsive.css      # Mobile breakpoints
│   ├── context/
│   │   └── AppContext.jsx      # Global state
│   ├── utils/
│   │   ├── firebase.js         # Firebase init (reads from .env)
│   │   ├── aiService.js        # Groq API calls
│   │   ├── auth.js             # Auth helpers
│   │   ├── firestore.js        # DB helpers
│   │   └── pdfStorage.js       # PDF helpers
│   └── components/
│       ├── Auth/               # Login, Register
│       ├── Layout/             # Navbar (desktop + mobile)
│       ├── Library/            # PDF book grid
│       ├── Reader/             # PDF reader + highlights
│       ├── Notes/              # Notes manager
│       ├── Quiz/               # AI quiz generator
│       ├── Flashcards/         # Flashcard decks
│       ├── ExamPaper/          # Exam paper builder
│       └── AI/                 # AI chat assistant
├── android/                    # (generated) Android project
└── ios/                        # (generated) iOS project
```

---

## Features

- Firebase Auth (email/password, Google, GitHub)
- PDF Library with drag-and-drop upload
- Smart PDF reader: highlights, notes, bookmarks, snip tool
- In-reader AI explanation sidebar
- Translation panel
- AI chat assistant
- Quiz generator
- Flashcard decks
- Exam paper builder
- Dark mode
- Offline reading
- Responsive: web, tablet, mobile
