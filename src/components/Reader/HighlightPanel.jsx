import React, { useState } from 'react';
import { X, Bookmark, Highlighter, StickyNote, Trash2, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function HighlightPanel({ bookId, highlights, bookmarks, colors, onGoPage, onEditNote, onClose }) {
  const { dispatch } = useApp();
  const [tab, setTab] = useState('highlights');

  const colorStyle = (id) => colors.find(c => c.id === id)?.css || 'var(--highlight-yellow)';

  const removeHighlight = (id) => {
    dispatch({ type: 'REMOVE_HIGHLIGHT', payload: { bookId, highlightId: id } });
  };

  const removeBookmark = (page) => {
    dispatch({ type: 'TOGGLE_BOOKMARK', payload: { bookId, page } });
  };

  // Separate highlights and notes by type field
  const pureHighlights = highlights.filter(h => h.type !== 'note');
  const notes = highlights.filter(h => h.type === 'note');

  const sorted = (arr) => [...arr].sort((a, b) => a.page - b.page);
  const sortedBookmarks = [...bookmarks].sort((a, b) => a - b);

  const renderItem = (h, isNote = false) => (
    <div key={h.id} className="highlight-item" onClick={() => onGoPage(h.page)}>
      <div className="highlight-bar" style={{ background: colorStyle(h.color) }} />
      <div className="highlight-body">
        <div className="highlight-text">"{h.text}"</div>
        {h.note && (
          <div className="highlight-note">
            <StickyNote size={11} /> {h.note}
          </div>
        )}
        {isNote && !h.note && (
          <div className="highlight-note" style={{ opacity: 0.5, fontStyle: 'italic' }}>
            <StickyNote size={11} /> No note written yet — click ✏️ to add
          </div>
        )}
        <div className="highlight-footer">
          <span className="highlight-page">Page {h.page}</span>
          <div className="highlight-actions">
            <button onClick={(e) => { e.stopPropagation(); onEditNote(h); }} title="Edit note">
              <StickyNote size={12} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); removeHighlight(h.id); }} title="Remove">
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="reader-sidebar fade-in">
      <div className="sidebar-header">
        <div className="sidebar-tabs">
          <button className={tab === 'highlights' ? 'active' : ''} onClick={() => setTab('highlights')}>
            <Highlighter size={13} /> Highlights ({pureHighlights.length})
          </button>
          <button className={tab === 'notes' ? 'active' : ''} onClick={() => setTab('notes')}>
            <StickyNote size={13} /> Notes ({notes.length})
          </button>
          <button className={tab === 'bookmarks' ? 'active' : ''} onClick={() => setTab('bookmarks')}>
            <Bookmark size={13} /> Bookmarks ({bookmarks.length})
          </button>
        </div>
        <button className="sidebar-close" onClick={onClose}><X size={16} /></button>
      </div>

      <div className="sidebar-content">
        {tab === 'highlights' && (
          pureHighlights.length === 0 ? (
            <div className="sidebar-empty">
              <Highlighter size={28} strokeWidth={1} />
              <p>No highlights yet</p>
              <span>Select text and tap the highlighter icon</span>
            </div>
          ) : sorted(pureHighlights).map(h => renderItem(h, false))
        )}

        {tab === 'notes' && (
          notes.length === 0 ? (
            <div className="sidebar-empty">
              <StickyNote size={28} strokeWidth={1} />
              <p>No notes yet</p>
              <span>Select text and tap the note icon to add a note</span>
            </div>
          ) : sorted(notes).map(h => renderItem(h, true))
        )}

        {tab === 'bookmarks' && (
          sortedBookmarks.length === 0 ? (
            <div className="sidebar-empty">
              <Bookmark size={28} strokeWidth={1} />
              <p>No bookmarks yet</p>
              <span>Click the bookmark icon to save a page</span>
            </div>
          ) : (
            sortedBookmarks.map(page => (
              <div key={page} className="bookmark-item" onClick={() => onGoPage(page)}>
                <Bookmark size={16} className="bm-icon" />
                <span>Page {page}</span>
                <div className="bm-right">
                  <ChevronRight size={14} className="bm-go" />
                  <button onClick={(e) => { e.stopPropagation(); removeBookmark(page); }}>
                    <X size={12} />
                  </button>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}
