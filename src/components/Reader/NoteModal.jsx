import React, { useState } from 'react';
import { X, Trash2, Check, StickyNote } from 'lucide-react';

export default function NoteModal({ highlight, onSave, onDelete, onClose }) {
  const [note, setNote] = useState(highlight.note || '');

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <StickyNote size={16} />
            <span>Note</span>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        {highlight.text && (
          <div className="modal-highlight-preview">
            "{highlight.text.length > 120 ? highlight.text.slice(0, 120) + '…' : highlight.text}"
          </div>
        )}

        <textarea
          className="modal-textarea"
          placeholder="Add a note to this highlight…"
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={4}
          autoFocus
        />

        <div className="modal-actions">
          <button className="btn-secondary modal-delete" onClick={onDelete}>
            <Trash2 size={14} /> Delete highlight
          </button>
          <button className="btn-amber" onClick={() => onSave(note)}>
            <Check size={14} /> Save note
          </button>
        </div>
      </div>
    </div>
  );
}
