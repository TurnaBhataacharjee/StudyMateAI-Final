import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  ChevronLeft, ChevronRight, Bookmark, BookmarkCheck, Highlighter,
  StickyNote, Sparkles, ArrowLeft, List,
  X, BookOpen, Minus, Plus, Languages
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import HighlightPanel from './HighlightPanel';
import NoteModal from './NoteModal';
import AISidebar from './AISidebar';
import TranslatePanel from './TranslatePanel';
import SnipTool from './SnipTool';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import './Reader.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const COLORS = [
  { id: 'yellow', label: 'Yellow', css: 'var(--highlight-yellow)' },
  { id: 'blue',   label: 'Blue',   css: 'var(--highlight-blue)'   },
  { id: 'pink',   label: 'Pink',   css: 'var(--highlight-pink)'   },
  { id: 'green',  label: 'Green',  css: 'var(--highlight-green)'  },
];

export default function ReaderPage({ onBack }) {
  const { state, dispatch } = useApp();
  // Use let so we can patch url with cloudinaryUrl if needed
  let book             = state.currentBook;
  const bookId         = book?.id;
  const highlights     = state.highlights[bookId] || [];
  const bookmarks      = state.bookmarks[bookId]  || [];

  const [numPages,       setNumPages]       = useState(null);
  const [scale,          setScale]          = useState(1.0);
  const [selection,      setSelection]      = useState(null);
  const [selectedText,   setSelectedText]   = useState('');
  const [activeColor,    setActiveColor]    = useState('yellow');
  const [showHighlights, setShowHighlights] = useState(false);
  const [showTOC,        setShowTOC]        = useState(false);
  const [showTranslate,  setShowTranslate]  = useState(false);
  const [noteTarget,     setNoteTarget]     = useState(null);
  const [aiPanel,        setAiPanel]        = useState(false);
  const [snipping,       setSnipping]       = useState(false);
  const [visiblePages,   setVisiblePages]   = useState(new Set([1, 2, 3]));
  const [inputPage,      setInputPage]      = useState('1');

  const currentPage  = state.currentPage;
  const isBookmarked = bookmarks.includes(currentPage);
  const viewerRef    = useRef(null);
  const observerRef  = useRef(null);
  const aiSidebarRef = useRef(null);

  const closeSidebars = (except) => {
    if (except !== 'toc')        setShowTOC(false);
    if (except !== 'highlights') setShowHighlights(false);
    if (except !== 'ai')         setAiPanel(false);
    if (except !== 'translate')  setShowTranslate(false);
  };

  const navigatingRef = React.useRef(false);

  const goTo = useCallback((page) => {
    const p = Math.max(1, Math.min(page, numPages || 1));
    dispatch({ type: 'SET_PAGE', payload: p });
    setInputPage(String(p));
    const el = document.getElementById(`pdf-page-${p}`);
    if (el && viewerRef.current) {
      navigatingRef.current = true;
      viewerRef.current.scrollTo({ top: el.offsetTop - 16, behavior: 'smooth' });
      clearTimeout(window._navTimer);
      window._navTimer = setTimeout(() => { navigatingRef.current = false; }, 800);
    }
  }, [numPages, dispatch]);

  // IntersectionObserver for lazy loading
  // Uses ratio tracking so the counter always shows the MOST VISIBLE page,
  // not just the first one that enters the large rootMargin pre-load zone.
  const ratioMapRef = React.useRef({});
  useEffect(() => {
    if (!numPages) return;
    if (observerRef.current) observerRef.current.disconnect();
    const observer = new IntersectionObserver(
      (entries) => {
        // Track intersection ratio for every observed page
        entries.forEach(entry => {
          const pg = parseInt(entry.target.dataset.page);
          if (pg) ratioMapRef.current[pg] = entry.intersectionRatio;
        });

        // Find the page with the highest visible ratio = most on screen
        let bestPage = null, bestRatio = 0;
        Object.keys(ratioMapRef.current).forEach(k => {
          if (ratioMapRef.current[k] > bestRatio) {
            bestRatio = ratioMapRef.current[k];
            bestPage  = parseInt(k);
          }
        });

        // Pre-load neighbours
        setVisiblePages(prev => {
          const next = new Set(prev);
          entries.forEach(entry => {
            const pg = parseInt(entry.target.dataset.page);
            if (!pg) return;
            if (entry.intersectionRatio > 0) {
              next.add(pg);
              if (pg > 1) next.add(pg - 1);
              if (pg < numPages) next.add(pg + 1);
            }
          });
          return next;
        });

        // Only update page counter when NOT doing a programmatic goTo scroll
        if (bestPage && bestRatio > 0 && !navigatingRef.current) {
          dispatch({ type: 'SET_PAGE', payload: bestPage });
          setInputPage(String(bestPage));
        }
      },
      { root: viewerRef.current, threshold: Array.from({ length: 11 }, (_, i) => i * 0.1) }
    );
    observerRef.current = observer;
    setTimeout(() => {
      for (let i = 1; i <= numPages; i++) {
        const el = document.getElementById(`pdf-page-${i}`);
        if (el) observer.observe(el);
      }
    }, 200);
    return () => observer.disconnect();
  }, [numPages, dispatch]);

  // Text selection
  const handleTextSelect = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { setSelection(null); return; }
    const text = sel.toString().trim();
    if (text.length < 3) { setSelection(null); return; }
    const range = sel.getRangeAt(0);
    const rect  = range.getBoundingClientRect();
    setSelection({ text, x: rect.left + rect.width / 2, y: rect.top - 10 });
    setSelectedText(text);
  }, []);

  const addHighlight = () => {
    if (!selection) return;
    dispatch({ type: 'ADD_HIGHLIGHT', payload: { bookId, highlight: {
      id: Date.now().toString(), page: currentPage,
      text: selection.text, color: activeColor, note: '',
      type: 'highlight',
      bookTitle: book?.title || '',
      createdAt: new Date().toISOString(),
    }}});
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  };

  const addNote = () => {
    if (!selection) return;
    const newItem = {
      id: Date.now().toString(), page: currentPage,
      text: selection.text, color: activeColor, note: '',
      type: 'note',
      bookTitle: book?.title || '',
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_HIGHLIGHT', payload: { bookId, highlight: newItem } });
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setNoteTarget(newItem);
  };

  const openTranslate = () => {
    if (!selection) return;
    setSelectedText(selection.text);
    setShowTranslate(true);
    closeSidebars('translate');
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  };

  const addAIExplanation = () => {
    if (!selection) return;
    const text = selection.text;
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    setAiPanel(true);
    closeSidebars('ai');
    setTimeout(() => { aiSidebarRef.current?.sendMessage('Explain this: ' + text); }, 50);
  };

  const startSnip = useCallback(() => { setSnipping(true); setSelection(null); }, []);
  const handleSnipCapture = useCallback((dataUrl) => {
    setSnipping(false);
    setAiPanel(true);
    closeSidebars('ai');
    setTimeout(() => { aiSidebarRef.current?.receiveSnip(dataUrl); }, 50);
  }, []);
  const handleSnipCancel = useCallback(() => setSnipping(false), []);

  // ── No book ───────────────────────────────────────────────────────────────
  if (!book) return null;

  // ── Cloudinary fallback — if no local blob URL, use cloudinaryUrl ─────────
  if (!book.url && book.cloudinaryUrl) {
    book = { ...book, url: book.cloudinaryUrl };
  }

  // ── No URL at all — show error ────────────────────────────────────────────
  if (!book.url) {
    return (
      <div className="reader-layout">
        <div className="reader-topbar">
          <button className="reader-back-btn" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          <div className="reader-title">{book.title}</div>
        </div>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: 'calc(100vh - 56px)', gap: 16,
          fontFamily: 'var(--font-body)', color: 'var(--ink-secondary)',
          textAlign: 'center', padding: '0 24px',
        }}>
          <BookOpen size={56} strokeWidth={1} style={{ opacity: 0.4 }} />
          <div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--ink)', fontSize: 18 }}>
              PDF not available on this device
            </h3>
            <p style={{ margin: 0, fontSize: 14, maxWidth: 380 }}>
              Go back to your library and re-upload the PDF.
            </p>
          </div>
          <button className="btn-amber" onClick={onBack} style={{ marginTop: 8 }}>
            ← Back to Library
          </button>
        </div>
      </div>
    );
  }

  const sidebarOpen = aiPanel || showHighlights || showTOC || showTranslate;

  return (
    <div className="reader-layout">
      {snipping && (
        <SnipTool onCapture={handleSnipCapture} onCancel={handleSnipCancel} />
      )}

      {/* Topbar */}
      <div className="reader-topbar">
        <button className="reader-back-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="reader-title">{book.title}</div>

        <div className="reader-page-controls">
          <button className="reader-nav-btn" onClick={() => goTo(currentPage - 1)} disabled={currentPage <= 1}>
            <ChevronLeft size={18} />
          </button>
          <input
            className="reader-page-input"
            type="number"
            value={inputPage}
            min={1} max={numPages || 1}
            onChange={e => setInputPage(e.target.value)}
            onBlur={e => goTo(parseInt(e.target.value) || 1)}
            onKeyDown={e => e.key === 'Enter' && goTo(parseInt(inputPage) || 1)}
          />
          <span className="reader-page-total">of {numPages || '--'}</span>
          <button className="reader-nav-btn" onClick={() => goTo(currentPage + 1)} disabled={currentPage >= (numPages || 1)}>
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="reader-zoom-controls">
          <button onClick={() => setScale(s => Math.max(0.5, parseFloat((s - 0.1).toFixed(1))))}><Minus size={14} /></button>
          <span>{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.min(3.0, parseFloat((s + 0.1).toFixed(1))))}><Plus size={14} /></button>
          <button className="zoom-reset" onClick={() => setScale(1.0)}>Reset</button>
        </div>

        <div className="reader-tools">
          <div className="color-picker-inline">
            {COLORS.map(c => (
              <button key={c.id} className={`color-dot-sm ${activeColor === c.id ? 'active' : ''}`}
                style={{ '--c': c.css }} onClick={() => setActiveColor(c.id)} title={c.label} />
            ))}
          </div>
          <button className={`tool-icon-btn ${isBookmarked ? 'active' : ''}`}
            onClick={() => dispatch({ type: 'TOGGLE_BOOKMARK', payload: { bookId, page: currentPage } })}
            title="Bookmark">
            {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </button>
          <button className={`tool-icon-btn ${showTOC ? 'active' : ''}`}
            onClick={() => { setShowTOC(v => !v); closeSidebars('toc'); }}
            title="Table of Contents">
            <BookOpen size={18} />
          </button>
          <button className={`tool-icon-btn ${showHighlights ? 'active' : ''}`}
            onClick={() => { setShowHighlights(v => !v); closeSidebars('highlights'); }}
            title="Highlights & Notes">
            <List size={18} />
          </button>
          <button className={`tool-icon-btn ${showTranslate ? 'active' : ''}`}
            onClick={() => { setShowTranslate(v => !v); closeSidebars('translate'); }}
            title="Translate">
            <Languages size={18} />
          </button>
          <button className={`tool-icon-btn ${aiPanel ? 'active' : ''}`}
            onClick={() => { setAiPanel(v => !v); closeSidebars('ai'); }}
            title="AI Assistant">
            <Sparkles size={18} />
          </button>
        </div>
      </div>

      <div className={`reader-body${sidebarOpen ? ' sidebar-open' : ''}`}>
        {/* TOC */}
        {showTOC && (
          <div className="reader-sidebar-panel fade-in">
            <div className="panel-header">
              <span><BookOpen size={15} /> Table of Contents</span>
              <button onClick={() => setShowTOC(false)} aria-label="Close table of contents"><X size={15} /></button>
            </div>
            <div className="panel-body">
              {numPages ? (
                <>
                  <div className="toc-total">📄 {numPages} pages total</div>
                  {Array.from({ length: Math.ceil(numPages / 10) }, (_, i) => {
                    const start = i * 10 + 1;
                    const end   = Math.min((i + 1) * 10, numPages);
                    return (
                      <div key={i} className="toc-group">
                        <div className="toc-label">Pages {start}–{end}</div>
                        <div className="toc-grid">
                          {Array.from({ length: end - start + 1 }, (_, j) => {
                            const pg = start + j;
                            return (
                              <button key={pg}
                                className={`toc-btn ${pg === currentPage ? 'active' : ''} ${bookmarks.includes(pg) ? 'bm' : ''}`}
                                onClick={() => goTo(pg)}>
                                {pg}
                                {bookmarks.includes(pg) && <span className="toc-dot" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </>
              ) : <p className="panel-empty">Loading…</p>}
            </div>
          </div>
        )}

        {/* PDF Viewer */}
        <div
          ref={viewerRef}
          className={`pdf-viewer-area ${sidebarOpen ? 'with-sidebar' : ''}`}
          onMouseUp={handleTextSelect}
        >
          <Document
            file={book.url}
            onLoadSuccess={({ numPages }) => {
              setNumPages(numPages);
              setVisiblePages(new Set([1, 2, 3]));
            }}
            loading={<div className="pdf-doc-loading"><span className="spinner" /><p>Loading document…</p></div>}
            error={<div className="pdf-doc-error"><p>⚠️ Failed to load PDF. Please go back and re-upload the book.</p></div>}
          >
            {Array.from({ length: numPages || 0 }, (_, i) => i + 1).map(pageNum => (
              <div key={pageNum} id={`pdf-page-${pageNum}`} data-page={pageNum} className="pdf-page-entry">
                {visiblePages.has(pageNum) ? (
                  <Page pageNumber={pageNum} scale={scale}
                    renderTextLayer={true} renderAnnotationLayer={true}
                    className="pdf-rendered-page" />
                ) : (
                  <div className="pdf-page-stub" style={{ height: Math.round(842 * scale) }}>
                    <span>{pageNum}</span>
                  </div>
                )}
              </div>
            ))}
          </Document>
        </div>

        {/* Sidebars */}
        {showHighlights && (
          <HighlightPanel bookId={bookId} highlights={highlights} bookmarks={bookmarks}
            colors={COLORS} onGoPage={goTo} onEditNote={h => setNoteTarget(h)}
            onClose={() => setShowHighlights(false)} />
        )}
        {showTranslate && (
          <TranslatePanel selectedText={selectedText} onClose={() => setShowTranslate(false)} />
        )}
        {aiPanel && (
          <AISidebar ref={aiSidebarRef} book={book} numPages={numPages} onClose={() => setAiPanel(false)} onStartSnip={startSnip} />
        )}
      </div>

      {/* Selection popup */}
      {selection && (
        <div className="selection-popup" style={{ left: selection.x, top: selection.y + window.scrollY }}>
          <button onClick={addHighlight} title="Highlight" aria-label="Highlight selection"><Highlighter size={14} /></button>
          <button onClick={addNote} title="Note" aria-label="Add note"><StickyNote size={14} /></button>
          <button onClick={openTranslate} title="Translate" aria-label="Translate selection"><Languages size={14} /></button>
          <button onClick={addAIExplanation} title="AI Explain" aria-label="AI explain selection"><Sparkles size={14} /></button>
          <button onClick={() => setSelection(null)} aria-label="Dismiss"><X size={14} /></button>
        </div>
      )}

      {noteTarget && (
        <NoteModal highlight={noteTarget} bookId={bookId}
          onSave={note => { dispatch({ type: 'UPDATE_HIGHLIGHT_NOTE', payload: { bookId, highlightId: noteTarget.id, note } }); setNoteTarget(null); }}
          onDelete={() => { dispatch({ type: 'REMOVE_HIGHLIGHT', payload: { bookId, highlightId: noteTarget.id } }); setNoteTarget(null); }}
          onClose={() => setNoteTarget(null)} />
      )}
    </div>
  );
}
