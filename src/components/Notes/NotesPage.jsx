import React, { useState, useMemo } from 'react';
import {
  StickyNote, Search, Download, BookOpen, Trash2,
  FileText, PenLine, Hash, Palette, Highlighter,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './Notes.css';

const COLOR_META = {
  yellow: { label: 'Yellow', hex: '#f5c800', bg: 'rgba(255,220,50,0.35)' },
  blue:   { label: 'Blue',   hex: '#3fa0dc', bg: 'rgba(80,160,220,0.30)' },
  pink:   { label: 'Pink',   hex: '#d94f80', bg: 'rgba(220,80,120,0.28)' },
  green:  { label: 'Green',  hex: '#3ab46a', bg: 'rgba(60,180,100,0.30)' },
};

export default function NotesPage({ onBack, onGoToBook }) {
  const { state, dispatch } = useApp();
  const [search, setSearch]           = useState('');
  const [filterBook, setFilterBook]   = useState('all');
  const [filterColor, setFilterColor] = useState('all');
  const [filterType, setFilterType]   = useState('all'); // 'all' | 'highlights' | 'notes'
  const [groupByBook, setGroupByBook] = useState(false);

  // ── Flatten all highlights ─────────────────────────────────────────────
  const allHighlights = useMemo(() =>
    Object.entries(state.highlights).flatMap(([bookId, highlights]) =>
      (highlights || []).map(h => ({
        ...h,
        bookId,
        bookTitle: state.books.find(b => b.id === bookId)?.title || 'Unknown Book',
      }))
    ), [state.highlights, state.books]);

  // Separate counts for stats bar
  const pureHighlights = allHighlights.filter(h => h.type !== 'note');
  const pureNotes      = allHighlights.filter(h => h.type === 'note');
  // Legacy items (no type field) with a written note still show in "with notes" count
  const withNotes      = allHighlights.filter(h => h.note?.trim());

  // ── Filtered list ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return allHighlights.filter(h => {
      const q = search.toLowerCase();
      const matchSearch = !q ||
        h.text?.toLowerCase().includes(q) ||
        (h.note || '').toLowerCase().includes(q) ||
        h.bookTitle.toLowerCase().includes(q);
      const matchBook  = filterBook  === 'all' || h.bookId === filterBook;
      const matchColor = filterColor === 'all' || h.color  === filterColor;
      const matchType  =
        filterType === 'all'        ? true :
        filterType === 'highlights' ? h.type !== 'note' :
        filterType === 'notes'      ? h.type === 'note' :
        true;
      return matchSearch && matchBook && matchColor && matchType;
    });
  }, [allHighlights, search, filterBook, filterColor, filterType]);

  // ── Grouped view ───────────────────────────────────────────────────────
  const grouped = useMemo(() => {
    if (!groupByBook) return null;
    const map = {};
    filtered.forEach(h => {
      if (!map[h.bookId]) map[h.bookId] = { title: h.bookTitle, items: [] };
      map[h.bookId].items.push(h);
    });
    return Object.entries(map);
  }, [filtered, groupByBook]);

  // ── Export ─────────────────────────────────────────────────────────────
  const exportNotes = () => {
    const lines = [];
    state.books.forEach(book => {
      const bookHighlights = state.highlights[book.id] || [];
      if (!bookHighlights.length) return;
      lines.push(`\n${'='.repeat(50)}`);
      lines.push(`📚 ${book.title}`);
      lines.push('='.repeat(50));
      bookHighlights.forEach(h => {
        lines.push(`\n[Page ${h.page}] "${h.text}"`);
        if (h.note) lines.push(`📝 Note: ${h.note}`);
      });
    });
    if (!lines.length) { alert('No highlights to export!'); return; }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'studymate-notes.txt';
    a.click();
  };

  const removeHighlight = (bookId, highlightId) =>
    dispatch({ type: 'REMOVE_HIGHLIGHT', payload: { bookId, highlightId } });

  // ── Single card ────────────────────────────────────────────────────────
  const NoteCard = ({ h }) => {
    const meta = COLOR_META[h.color] || COLOR_META.yellow;
    const isNote = h.type === 'note';
    return (
      <div className="note-card card">
        <div className="note-card-bar" style={{ background: meta.bg, borderLeft: `3px solid ${meta.hex}` }} />
        <div className="note-card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <div className="note-color-chip" style={{ background: meta.bg, color: meta.hex }}>
              <span className="note-color-dot" style={{ background: meta.hex }} />
              {meta.label}
            </div>
            {isNote && (
              <span className="note-type-badge note-badge">
                <StickyNote size={10} /> Note
              </span>
            )}
            {!isNote && (
              <span className="note-type-badge highlight-badge">
                <Highlighter size={10} /> Highlight
              </span>
            )}
          </div>
          <div className="note-highlight-text">"{h.text}"</div>
          {h.note && (
            <div className="note-text">
              <PenLine size={12} />
              <span>{h.note}</span>
            </div>
          )}
          {isNote && !h.note && (
            <div className="note-text" style={{ opacity: 0.45, fontStyle: 'italic' }}>
              <PenLine size={12} />
              <span>No note written yet</span>
            </div>
          )}
          <div className="note-footer">
            <div className="note-meta">
              <BookOpen size={11} />
              <span className="note-book-name">{h.bookTitle}</span>
              <span className="note-dot">·</span>
              <span>Page {h.page}</span>
            </div>
            <div className="note-actions">
              <button
                className="note-action-btn go-btn"
                onClick={() => onGoToBook?.(h.bookId, h.page)}
                title="Go to page"
              >
                <FileText size={12} />
              </button>
              <button
                className="note-action-btn del-btn"
                onClick={() => removeHighlight(h.bookId, h.id)}
                title="Delete"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="notes-page page-wrap fade-in">

      {/* Header */}
      <div className="notes-header">
        <div className="notes-title">
          <StickyNote size={22} className="notes-icon" />
          <h1>My Notes</h1>
        </div>
        <div className="notes-header-actions">
          <button className="btn-secondary" onClick={exportNotes}>
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      {/* Stats bar — clickable type filter pills */}
      <div className="notes-stats">
        <button
          className={`stat-pill stat-pill-btn ${filterType === 'highlights' ? 'stat-pill-active' : ''}`}
          onClick={() => setFilterType(t => t === 'highlights' ? 'all' : 'highlights')}
          title="Show highlights only"
        >
          <Highlighter size={13} />
          <span><strong>{pureHighlights.length}</strong> highlights</span>
        </button>
        <button
          className={`stat-pill stat-pill-btn ${filterType === 'notes' ? 'stat-pill-active' : ''}`}
          onClick={() => setFilterType(t => t === 'notes' ? 'all' : 'notes')}
          title="Show notes only"
        >
          <PenLine size={13} />
          <span><strong>{pureNotes.length}</strong> notes</span>
        </button>
        <div className="stat-pill">
          <BookOpen size={13} />
          <span><strong>{state.books.length}</strong> books</span>
        </div>
        <div className="stat-colors">
          {Object.entries(COLOR_META).map(([key, m]) => {
            const count = allHighlights.filter(h => h.color === key).length;
            if (!count) return null;
            return (
              <span key={key} className="stat-color-dot" style={{ background: m.hex }} title={`${m.label}: ${count}`}>
                {count}
              </span>
            );
          })}
        </div>
        {filterType !== 'all' && (
          <button
            className="stat-pill stat-pill-btn stat-clear-btn"
            onClick={() => setFilterType('all')}
            title="Show all"
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="notes-filters">
        <div className="notes-search-wrap">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            placeholder="Search highlights and notes…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="library-search"
          />
        </div>

        <select
          className="notes-book-filter"
          value={filterBook}
          onChange={e => setFilterBook(e.target.value)}
        >
          <option value="all">All books</option>
          {state.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>

        <div className="color-filter-row">
          <button
            className={`color-filter-btn ${filterColor === 'all' ? 'active' : ''}`}
            onClick={() => setFilterColor('all')}
          >
            <Palette size={13} /> All
          </button>
          {Object.entries(COLOR_META).map(([key, m]) => (
            <button
              key={key}
              className={`color-filter-btn ${filterColor === key ? 'active' : ''}`}
              onClick={() => setFilterColor(filterColor === key ? 'all' : key)}
              style={filterColor === key ? { background: m.bg, borderColor: m.hex, color: m.hex } : {}}
              title={m.label}
            >
              <span className="color-filter-dot" style={{ background: m.hex }} />
              {m.label}
            </button>
          ))}
        </div>

        <button
          className={`btn-secondary group-toggle ${groupByBook ? 'active' : ''}`}
          onClick={() => setGroupByBook(g => !g)}
        >
          <BookOpen size={14} />
          {groupByBook ? 'Grouped' : 'Group'}
        </button>
      </div>

      {/* Empty states */}
      {allHighlights.length === 0 ? (
        <div className="notes-empty">
          <div className="notes-empty-icon">
            <StickyNote size={44} strokeWidth={1.2} />
          </div>
          <h3>No highlights yet</h3>
          <p>Open a book, select any text, and pick a highlight color — it'll appear here instantly.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="notes-empty">
          <div className="notes-empty-icon">
            <Search size={36} strokeWidth={1.2} />
          </div>
          <h3>No results found</h3>
          <p>Try a different search term or clear the filters.</p>
          <button className="btn-secondary" onClick={() => { setSearch(''); setFilterBook('all'); setFilterColor('all'); setFilterType('all'); }}>
            Clear filters
          </button>
        </div>
      ) : groupByBook && grouped ? (
        <div className="notes-grouped">
          {grouped.map(([bookId, { title, items }]) => (
            <div key={bookId} className="notes-group">
              <div className="notes-group-header">
                <BookOpen size={15} />
                <span>{title}</span>
                <span className="notes-group-count">{items.length}</span>
              </div>
              <div className="notes-grid">
                {items.map(h => <NoteCard key={h.id} h={h} />)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="notes-grid">
          {filtered.map(h => <NoteCard key={h.id} h={h} />)}
        </div>
      )}
    </div>
  );
}
