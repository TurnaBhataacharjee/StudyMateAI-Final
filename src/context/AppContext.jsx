import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../utils/firebase';
import {
  loadUserData, saveProgress, saveHighlight,
  updateHighlightNote, deleteHighlight, saveBookmarks,
  getHighlights, getBookmarks,
} from '../utils/firestore';
import { getPDF } from '../utils/pdfStorage';

const AppContext = createContext(null);

const initialState = {
  user: null,
  authLoading: true,
  books: [],
  dataLoading: false,
  currentBook: null,
  currentPage: 1,
  highlights: {},
  bookmarks: {},
  readingProgress: {},
  aiHistory: [],
};

function appReducer(state, action) {
  switch (action.type) {

    case 'SET_AUTH_LOADING':
      return { ...state, authLoading: action.payload };

    case 'LOGIN':
      return { ...state, user: action.payload, authLoading: false };

    case 'LOGOUT':
      return { ...initialState, authLoading: false };

    case 'SET_DATA_LOADING':
      return { ...state, dataLoading: action.payload };

    case 'LOAD_USER_DATA':
      return {
        ...state,
        books: action.payload.books || [],
        readingProgress: action.payload.readingProgress || {},
        highlights: action.payload.highlights || {},
        dataLoading: false,
      };

    case 'UPDATE_BOOK_URL':
      return {
        ...state,
        books: state.books.map(b =>
          b.id === action.payload.bookId ? { ...b, url: action.payload.url } : b
        ),
      };

    case 'ADD_BOOK':
      return { ...state, books: [action.payload, ...state.books] };

    case 'REMOVE_BOOK':
      return { ...state, books: state.books.filter(b => b.id !== action.payload) };

    case 'SET_CURRENT_BOOK':
      return {
        ...state,
        currentBook: action.payload,
        currentPage: state.readingProgress[action.payload?.id] || 1,
        highlights: { ...state.highlights },
        bookmarks: { ...state.bookmarks },
      };

    case 'SET_PAGE':
      return {
        ...state,
        currentPage: action.payload,
        readingProgress: {
          ...state.readingProgress,
          [state.currentBook?.id]: action.payload,
        },
      };

    case 'SET_HIGHLIGHTS':
      return {
        ...state,
        highlights: {
          ...state.highlights,
          [action.payload.bookId]: action.payload.highlights,
        },
      };

    case 'ADD_HIGHLIGHT': {
      const bookId = action.payload.bookId;
      const existing = state.highlights[bookId] || [];
      return {
        ...state,
        highlights: {
          ...state.highlights,
          [bookId]: [...existing, action.payload.highlight],
        },
      };
    }

    case 'UPDATE_HIGHLIGHT_NOTE': {
      const { bookId, highlightId, note } = action.payload;
      return {
        ...state,
        highlights: {
          ...state.highlights,
          [bookId]: (state.highlights[bookId] || []).map(h =>
            h.id === highlightId ? { ...h, note } : h
          ),
        },
      };
    }

    case 'REMOVE_HIGHLIGHT': {
      const { bookId, highlightId } = action.payload;
      return {
        ...state,
        highlights: {
          ...state.highlights,
          [bookId]: (state.highlights[bookId] || []).filter(h => h.id !== highlightId),
        },
      };
    }

    case 'SET_BOOKMARKS':
      return {
        ...state,
        bookmarks: {
          ...state.bookmarks,
          [action.payload.bookId]: action.payload.pages,
        },
      };

    case 'TOGGLE_BOOKMARK': {
      const { bookId, page } = action.payload;
      const existing = state.bookmarks[bookId] || [];
      const isBookmarked = existing.includes(page);
      return {
        ...state,
        bookmarks: {
          ...state.bookmarks,
          [bookId]: isBookmarked
            ? existing.filter(p => p !== page)
            : [...existing, page],
        },
      };
    }

    case 'ADD_AI_HISTORY':
      return {
        ...state,
        aiHistory: [action.payload, ...state.aiHistory].slice(0, 50),
      };

    case 'REMOVE_AI_HISTORY':
      return {
        ...state,
        aiHistory: state.aiHistory.filter((_, i) => i !== action.payload),
      };

    case 'CLEAR_AI_HISTORY':
      return { ...state, aiHistory: [] };

    default:
      return state;
  }
}

// Resolve the display name for a Firebase user.
// Priority: Firestore users/{uid}.name → Auth displayName → email prefix
async function resolveUserName(firebaseUser) {
  try {
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (snap.exists() && snap.data().name) {
      return snap.data().name;
    }
  } catch (_) { /* Firestore unavailable */ }

  if (firebaseUser.displayName) return firebaseUser.displayName;

  return firebaseUser.email.split('@')[0];
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Always read name from Firestore — it is written before Auth fires
        const name = await resolveUserName(firebaseUser);

        const user = {
          id: firebaseUser.uid,
          name,
          email: firebaseUser.email,
        };

        dispatch({ type: 'LOGIN', payload: user });
        dispatch({ type: 'SET_DATA_LOADING', payload: true });

        try {
          const data = await loadUserData(firebaseUser.uid);
          dispatch({ type: 'LOAD_USER_DATA', payload: data });

          // Refresh blob URLs from IndexedDB — they expire on every restart
          for (const book of (data.books || [])) {
            try {
              const freshUrl = await getPDF(book.id);
              if (freshUrl) {
                dispatch({ type: 'UPDATE_BOOK_URL', payload: { bookId: book.id, url: freshUrl } });
              }
            } catch (e) {
              console.warn('Could not reload PDF for:', book.id);
            }
          }
        } catch (e) {
          console.error('Error loading user data:', e);
          dispatch({ type: 'SET_DATA_LOADING', payload: false });
        }
      } else {
        dispatch({ type: 'LOGOUT' });
      }
    });
    return () => unsub();
  }, []);

  // Auto-save reading progress
  useEffect(() => {
    if (!state.user || !state.currentBook) return;
    const timer = setTimeout(() => {
      saveProgress(state.user.id, state.currentBook.id, state.currentPage).catch(console.error);
    }, 1000);
    return () => clearTimeout(timer);
  }, [state.currentPage, state.currentBook, state.user]);

  // Wrapped dispatch that syncs to Firestore
  const firebaseDispatch = useCallback(async (action) => {
    dispatch(action);
    if (!state.user) return;
    const uid = state.user.id;
    try {
      switch (action.type) {
        case 'ADD_HIGHLIGHT':
          await saveHighlight(uid, action.payload.bookId, action.payload.highlight);
          break;
        case 'UPDATE_HIGHLIGHT_NOTE':
          await updateHighlightNote(uid, action.payload.highlightId, action.payload.note);
          break;
        case 'REMOVE_HIGHLIGHT':
          await deleteHighlight(uid, action.payload.highlightId);
          break;
        case 'TOGGLE_BOOKMARK': {
          const { bookId, page } = action.payload;
          const existing = state.bookmarks[bookId] || [];
          const isBookmarked = existing.includes(page);
          const updated = isBookmarked
            ? existing.filter(p => p !== page)
            : [...existing, page];
          await saveBookmarks(uid, bookId, updated);
          break;
        }
        default:
          break;
      }
    } catch (e) {
      console.error('Firestore sync error:', e);
    }
  }, [state.user, state.bookmarks]);

  // Open book — try IndexedDB first, fall back to cloud URL
  const openBook = useCallback(async (book) => {
    let freshBook = { ...book };
    try {
      const localUrl = await getPDF(book.id);
      freshBook.url = localUrl || book.supabaseUrl || null;
    } catch (e) {
      console.error('Could not reload PDF URL:', e);
      freshBook.url = book.supabaseUrl || null;
    }

    dispatch({ type: 'SET_CURRENT_BOOK', payload: freshBook });

    if (!state.user) return;
    try {
      const [highlights, bookmarkPages] = await Promise.all([
        getHighlights(state.user.id, book.id),
        getBookmarks(state.user.id, book.id),
      ]);
      dispatch({ type: 'SET_HIGHLIGHTS', payload: { bookId: book.id, highlights } });
      dispatch({ type: 'SET_BOOKMARKS', payload: { bookId: book.id, pages: bookmarkPages } });
    } catch (e) {
      console.error('Error loading book data:', e);
    }
  }, [state.user]);

  return (
    <AppContext.Provider value={{ state, dispatch: firebaseDispatch, openBook }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
