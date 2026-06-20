import React, { useState, useRef } from 'react';
import { Upload, BookOpen, Trash2, Clock, ChevronRight, Search, Plus, Loader, RefreshCw, Cloud } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadBook, deleteBook } from '../../utils/firestore';
import { savePDF, getPDF } from '../../utils/pdfStorage';
import './Library.css';
import { useNativeBack } from '../../hooks/useNativeBack';

export default function LibraryPage({ onOpenBook }) {
  useNativeBack(null, true);
  const { state, dispatch } = useApp();
  const [search,         setSearch]         = useState('');
  const [dragging,       setDragging]       = useState(false);
  const [uploading,      setUploading]      = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError,    setUploadError]    = useState('');
  const [reuploadingId,  setReuploadingId]  = useState(null);
  const fileRef      = useRef(null);
  const reuploadRef  = useRef(null);
  const reuploadBook = useRef(null);

  const filtered = state.books.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleFile = async (file) => {
    if (!file || file.type !== 'application/pdf') {
      setUploadError('Please upload a PDF file.');
      return;
    }
    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const book = await uploadBook(state.user.id, file, setUploadProgress);
      dispatch({ type: 'ADD_BOOK', payload: book });
    } catch (e) {
      setUploadError('Upload failed: ' + e.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleReupload = async (file, book) => {
    if (!file || file.type !== 'application/pdf') return;
    setReuploadingId(book.id);
    try {
      await savePDF(book.id, file);
      const freshUrl = await getPDF(book.id);
      dispatch({ type: 'UPDATE_BOOK_URL', payload: { bookId: book.id, url: freshUrl } });
    } catch (e) {
      alert('Re-upload failed: ' + e.message);
    } finally {
      setReuploadingId(null);
      reuploadBook.current = null;
      if (reuploadRef.current) reuploadRef.current.value = '';
    }
  };

  const onDrop           = (e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); };
  const onFileChange     = (e) => { handleFile(e.target.files[0]); e.target.value = ''; };
  const onReuploadChange = (e) => { if (reuploadBook.current) handleReupload(e.target.files[0], reuploadBook.current); };

  const triggerReupload = (e, book) => {
    e.stopPropagation();
    reuploadBook.current = book;
    reuploadRef.current?.click();
  };

  const removeBook = async (e, book) => {
    e.stopPropagation();
    if (!window.confirm('Remove this book from your library?')) return;
    try {
      await deleteBook(state.user.id, book.id);
      dispatch({ type: 'REMOVE_BOOK', payload: book.id });
    } catch (err) {
      alert('Failed to delete book: ' + err.message);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="library-page page-wrap fade-in">

      {/* Header */}
      <div className="library-header">
        <div>
          <h1>My Library</h1>
          <p>{state.books.length} book{state.books.length !== 1 ? 's' : ''} saved</p>
        </div>
        {/* On mobile: shows only + icon (label hidden via CSS) */}
        <button className="btn-amber" onClick={() => fileRef.current.click()} disabled={uploading}>
          <Plus size={16} />
          <span className="add-label">Add Book</span>
        </button>
      </div>

      {/* Hidden file inputs */}
      <input ref={fileRef}     type="file" accept=".pdf" onChange={onFileChange}      style={{ display: 'none' }} />
      <input ref={reuploadRef} type="file" accept=".pdf" onChange={onReuploadChange}  style={{ display: 'none' }} />

      {/* Upload Zone */}
      <div
        className={`upload-zone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !uploading && fileRef.current.click()}
      >
        {uploading ? (
          <>
            <div className="upload-icon"><Loader size={28} className="spin" /></div>
            <div className="upload-text">
              <strong>Uploading to cloud…</strong>
              <span>{uploadProgress}% complete</span>
            </div>
            <div className="upload-progress-bar">
              <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          </>
        ) : (
          <>
            <div className="upload-icon"><Upload size={28} /></div>
            <div className="upload-text">
              {/* Desktop label */}
              <strong className="upload-label-desktop">Drop a PDF here</strong>
              <span className="upload-sublabel-desktop">or click to browse — saved to cloud ☁️</span>
              {/* Mobile label */}
              <strong className="upload-label-mobile">Tap to browse</strong>
              <span className="upload-sublabel-mobile">PDF files • saved to cloud ☁️</span>
            </div>
          </>
        )}
      </div>

      {uploadError && <div className="upload-error">{uploadError}</div>}

      {/* Search */}
      {state.books.length > 0 && (
        <div className="library-search-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search books..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="library-search"
          />
        </div>
      )}

      {/* Book Grid */}
      {filtered.length === 0 && state.books.length === 0 ? (
        <div className="library-empty">
          <BookOpen size={48} strokeWidth={1} />
          <h3>Your library is empty</h3>
          <p>Upload your first PDF to get started</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="library-empty">
          <Search size={36} strokeWidth={1} />
          <h3>No results found</h3>
          <p>Try a different search term</p>
        </div>
      ) : (
        <div className="book-grid">
          {filtered.map(book => {
            const progress      = state.readingProgress[book.id];
            const isReuploading = reuploadingId === book.id;
            const hasCloud      = !!book.supabaseUrl;
            const isMissing     = !book.url && !hasCloud;

            return (
              <div
                key={book.id}
                className={`book-card ${isMissing ? 'missing' : ''}`}
                onClick={() => !isMissing && onOpenBook(book)}
              >
                <div className="book-cover">
                  <div className="book-spine" />
                  <div className="book-cover-content">
                    <BookOpen size={32} strokeWidth={1} />
                    <span className="book-ext">PDF</span>
                  </div>
                </div>

                <div className="book-info">
                  <h3 className="book-title">{book.title}</h3>
                  <div className="book-meta">
                    <span>{formatSize(book.size)}</span>
                    <span>•</span>
                    <span>{formatDate(book.uploadedAt)}</span>
                  </div>
                  {progress && !isMissing && (
                    <div className="book-progress">
                      <Clock size={12} />
                      <span>Last on page {progress}</span>
                    </div>
                  )}
                  {hasCloud && (
                    <div className="book-cloud-badge">
                      <Cloud size={11} /> Synced to cloud
                    </div>
                  )}
                  {isMissing && (
                    <div className="book-missing">⚠ Re-upload needed</div>
                  )}
                </div>

                <div className="book-actions">
                  {isMissing ? (
                    <button
                      className="book-reupload-btn"
                      onClick={(e) => triggerReupload(e, book)}
                      disabled={isReuploading}
                    >
                      {isReuploading
                        ? <><Loader size={13} className="spin" /> Restoring…</>
                        : <><RefreshCw size={13} /> Re-upload</>}
                    </button>
                  ) : (
                    <button className="book-open-btn">
                      Open <ChevronRight size={14} />
                    </button>
                  )}
                  <button className="book-delete-btn" onClick={(e) => removeBook(e, book)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
