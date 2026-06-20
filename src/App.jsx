import React from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import LoginPage from './components/Auth/LoginPage';
import RegisterPage from './components/Auth/RegisterPage';
import LibraryPage from './components/Library/LibraryPage';
import ReaderPage from './components/Reader/ReaderPage';
import AIPage from './components/AI/AIPage';
import NotesPage from './components/Notes/NotesPage';
import QuizPage from './components/Quiz/QuizPage';
import FlashcardsPage from './components/Flashcards/FlashcardsPage';
import ExamPaperPage from './components/ExamPaper/ExamPaperPage';
import Navbar from './components/Layout/Navbar';
import './styles/globals.css';

// ─── Loading Screen ───────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 16,
      background: 'var(--parchment)', fontFamily: 'var(--font-body)',
    }}>
      <span className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
      <p style={{ color: 'rgba(26,18,7,0.4)', fontSize: 14 }}>Loading StudyMate AI…</p>
    </div>
  );
}

// ─── Library loading placeholder ─────────────────────────────────────────────
function LibraryLoading() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: 'calc(100vh - 60px)', gap: 12, color: 'rgba(26,18,7,0.4)',
      fontSize: 14, fontFamily: 'var(--font-body)',
    }}>
      <span className="spinner" /> Loading your library…
    </div>
  );
}

// ─── Auth Guard ───────────────────────────────────────────────────────────────
function RequireAuth({ children }) {
  const { state } = useApp();
  if (state.authLoading) return <LoadingScreen />;
  if (!state.user) return <Navigate to="/login" replace />;
  return children;
}

// ─── App Shell (authenticated layout) ────────────────────────────────────────
function AppShell() {
  const { state, openBook } = useApp();
  const navigate = useNavigate();

  const handleOpenBook = (book) => {
    openBook(book);
    navigate('/reader');
  };

  return (
    <>
      <Navbar />
      <Routes>
        <Route
          path="/library"
          element={
            state.dataLoading
              ? <LibraryLoading />
              : <LibraryPage onOpenBook={handleOpenBook} />
          }
        />
        <Route
          path="/reader"
          element={<ReaderPage onBack={() => navigate('/library')} />}
        />
        <Route
          path="/notes"
          element={
            <NotesPage
              onBack={() => navigate('/library')}
              onGoToBook={(bookId) => {
                const book = state.books.find(b => b.id === bookId);
                if (book) { openBook(book); navigate('/reader'); }
              }}
            />
          }
        />
        <Route path="/quiz"       element={<QuizPage       onBack={() => navigate('/library')} />} />
        <Route path="/flashcards" element={<FlashcardsPage onBack={() => navigate('/library')} />} />
        <Route path="/exampaper"  element={<ExamPaperPage  onBack={() => navigate('/library')} />} />
        <Route path="/ai"         element={<AIPage />} />
        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/library" replace />} />
      </Routes>
    </>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
function AppRoutes() {
  const { state } = useApp();
  if (state.authLoading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/login"    element={state.user ? <Navigate to="/library" replace /> : <LoginPage />} />
      <Route path="/register" element={state.user ? <Navigate to="/library" replace /> : <RegisterPage />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
