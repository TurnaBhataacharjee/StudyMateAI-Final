import React, { useState, useEffect } from 'react';
import { BookOpen, Library, Sparkles, LogOut, ChevronDown, User,
         Brain, Layers, StickyNote, Moon, Sun, FileText } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { logout, getInitials } from '../../utils/auth';
import './Layout.css';

export default function Navbar() {
  const { state } = useApp();
  const navigate  = useNavigate();
  const location  = useLocation();
  const activePage = location.pathname.replace('/', '') || 'library';

  const [showMenu, setShowMenu] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const desktopNavItems = [
    { key: 'library',    label: 'Library',    icon: Library },
    { key: 'notes',      label: 'Notes',      icon: StickyNote },
    { key: 'quiz',       label: 'Quiz',       icon: Brain },
    { key: 'flashcards', label: 'Flashcards', icon: Layers },
    { key: 'exampaper',  label: 'Exam Paper', icon: FileText },
    { key: 'ai',         label: 'AI',         icon: Sparkles },
  ];

  const mobileTabItems = [
    { key: 'library',    label: 'Library',    icon: Library },
    { key: 'notes',      label: 'Notes',      icon: StickyNote },
    { key: 'quiz',       label: 'Quiz',       icon: Brain,    matchKeys: ['quiz', 'exampaper'] },
    { key: 'flashcards', label: 'Flashcards', icon: Layers },
    { key: 'ai',         label: 'AI',         icon: Sparkles },
  ];

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); } catch (e) { console.error(e); }
  };

  const isQuizArea = activePage === 'quiz' || activePage === 'exampaper';

  return (
    <>
      {/* ── Desktop navbar ── */}
      <nav className="navbar">
        <div className="navbar-brand" onClick={() => navigate('/library')} style={{ cursor: 'pointer' }}>
          <BookOpen size={22} strokeWidth={1.5} />
          <span>StudyMate AI</span>
        </div>

        <div className="navbar-links">
          {desktopNavItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`nav-link ${activePage === key ? 'active' : ''}`}
              onClick={() => navigate(`/${key}`)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        <div className="navbar-right">
          <button className="dark-toggle" onClick={() => setDarkMode(v => !v)}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <div className="navbar-user" onClick={() => setShowMenu(v => !v)}>
            <div className="user-avatar">{getInitials(state.user?.name)}</div>
            <div className="user-info">
              <span className="user-name">{state.user?.name}</span>
              <span className="user-email">{state.user?.email}</span>
            </div>
            <ChevronDown size={14} className={`chevron ${showMenu ? 'open' : ''}`} />
            {showMenu && (
              <div className="user-dropdown">
                <div className="dropdown-item profile-item">
                  <User size={14} />
                  <div>
                    <div className="dropdown-name">{state.user?.name}</div>
                    <div className="dropdown-email">{state.user?.email}</div>
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-item logout-item" onClick={handleLogout}>
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Mobile header ── */}
      <header className="mobile-header">
        <div className="navbar-brand" onClick={() => navigate('/library')} style={{ cursor: 'pointer' }}>
          <BookOpen size={18} strokeWidth={1.5} />
          <span>StudyMate AI</span>
        </div>
        <div className="mobile-header-right">
          <button className="mobile-icon-btn" onClick={() => setDarkMode(v => !v)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <div className="user-avatar" onClick={() => setShowMenu(v => !v)}
            role="button" aria-label="Open user menu" aria-expanded={showMenu}>
            {getInitials(state.user?.name)}
          </div>
          {showMenu && (
            <div className="user-dropdown user-dropdown--mobile">
              <div className="dropdown-item profile-item">
                <User size={14} />
                <div>
                  <div className="dropdown-name">{state.user?.name}</div>
                  <div className="dropdown-email">{state.user?.email}</div>
                </div>
              </div>
              <div className="dropdown-divider" />
              <button className="dropdown-item logout-item" onClick={handleLogout}>
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ── Quiz sub-tab bar ── */}
      {isQuizArea && (
        <div className="quiz-subtab-bar">
          <button className={`quiz-subtab ${activePage === 'quiz' ? 'active' : ''}`}
            onClick={() => navigate('/quiz')}>
            <Brain size={14} /> Quiz
          </button>
          <button className={`quiz-subtab ${activePage === 'exampaper' ? 'active' : ''}`}
            onClick={() => navigate('/exampaper')}>
            <FileText size={14} /> Exam Paper
          </button>
        </div>
      )}

      {/* ── Mobile bottom tab bar ── */}
      <nav className="bottom-tab-bar">
        {mobileTabItems.map(({ key, label, icon: Icon, matchKeys }) => {
          const isActive = matchKeys ? matchKeys.includes(activePage) : activePage === key;
          return (
            <button key={key}
              className={`tab-item ${isActive ? 'active' : ''}`}
              onClick={() => navigate(`/${key}`)}>
              <Icon size={20} strokeWidth={isActive ? 2.2 : 1.6} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
