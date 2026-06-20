import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, BookOpen, User, Bot, RotateCcw, Image, X, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { askStudyQuestion, analyzeImage, fileToBase64, detectImageRequest, generateImage } from '../../utils/aiService';
import { extractPdfContextAroundPage, parseTopicRef } from '../../utils/pdfTextExtractor';
import './AI.css';

// Markdown renderer with image support
function AIResponse({ content }) {
  const lines = content.split('\n');
  return (
    <div className="ai-markdown">
      {lines.map((line, i) => {
        if (!line.trim()) return <br key={i} />;

        // ── Render ![alt](url) as an image ──
        const imgMatch = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
        if (imgMatch) {
          return (
            <div key={i} style={{ margin: '12px 0' }}>
              <img
                src={imgMatch[2]}
                alt={imgMatch[1]}
                style={{ width: '100%', borderRadius: 10, border: '1px solid rgba(0,0,0,0.1)' }}
                onError={e => { e.target.style.display = 'none'; }}
              />
            </div>
          );
        }

        if (line.startsWith('### ')) return <p key={i} style={{ fontWeight: 700, margin: '10px 0 3px', fontSize: 15 }}>{line.slice(4)}</p>;
        if (line.startsWith('## '))  return <p key={i} style={{ fontWeight: 700, margin: '12px 0 4px', fontSize: 16 }}>{line.slice(3)}</p>;
        if (line.startsWith('# '))   return <p key={i} style={{ fontWeight: 700, margin: '14px 0 4px', fontSize: 17 }}>{line.slice(2)}</p>;
        if (line.startsWith('- ') || line.startsWith('• ')) return <p key={i} style={{ margin: '3px 0', paddingLeft: 14 }}>{'• ' + line.slice(2)}</p>;
        if (/^\d+\.\s/.test(line)) return <p key={i} style={{ margin: '3px 0', paddingLeft: 14 }}>{line}</p>;

        // Italic *text*
        const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
        return (
          <p key={i} style={{ margin: '4px 0' }}>
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) return <strong key={j}>{part.slice(2, -2)}</strong>;
              if (part.startsWith('*')  && part.endsWith('*'))  return <em key={j}>{part.slice(1, -1)}</em>;
              return part;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function AIPage() {
  const { state, dispatch } = useApp();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm your StudyMate AI Study Assistant\n\nI can help you:\n- Answer any study question\n- Explain difficult concepts, sections, diagrams, and figures\n- Analyze images, charts, and handwritten notes\n- Read your PDF books when you select a book context below\n\nWhat would you like to learn today?`,
    },
  ]);
  const [input,        setInput]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [extracting,   setExtracting]   = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const endRef   = useRef(null);
  const inputRef = useRef(null);
  const fileRef  = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleImageSelect = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Please select an image file (JPG, PNG, etc.)'); return; }
    if (file.size > 10 * 1024 * 1024) { alert('Image too large. Please use an image under 10MB.'); return; }
    const { base64, mimeType } = await fileToBase64(file);
    const url = URL.createObjectURL(file);
    setImagePreview({ url, base64, mimeType, name: file.name });
  };

  const onFileChange = (e) => { handleImageSelect(e.target.files[0]); e.target.value = ''; };
  const onDrop       = (e) => { e.preventDefault(); handleImageSelect(e.dataTransfer.files[0]); };
  const removeImage  = () => { if (imagePreview?.url) URL.revokeObjectURL(imagePreview.url); setImagePreview(null); };

  const send = async () => {
    if ((!input.trim() && !imagePreview) || loading) return;
    const question = input.trim();
    setInput('');

    const userMsg = { role: 'user', content: question || 'Please analyze this image.', image: imagePreview?.url || null };
    const historyWithUser = [...messages, userMsg];
    setMessages(historyWithUser);
    setLoading(true);

    const imgSnap = imagePreview;
    setImagePreview(null);

    try {
      let answer;

      // ── Check if user wants an image generated ──
      const imagePrompt = !imgSnap && detectImageRequest(question);
      if (imagePrompt) {
        setLoading(true);
        const imageUrl = await generateImage(imagePrompt);
        setMessages(prev => [...prev, {
          role: 'assistant',
          generatedImage: { url: imageUrl, prompt: imagePrompt },
          content: `🎨 Here's your image of **${imagePrompt}**!\n\nWould you like me to explain this topic?`
        }]);
        dispatch({ type: 'ADD_AI_HISTORY', payload: { type: 'question', query: question, answer: `Generated image: ${imagePrompt}`, bookId: selectedBook?.id } });
        setLoading(false);
        return;
      } else if (imgSnap) {
        answer = await analyzeImage(imgSnap.base64, imgSnap.mimeType, question);
      } else {
        let pdfContext = '';
        const topicRef = parseTopicRef(question);
        if (selectedBook?.url) {
          setExtracting(true);
          const currentPage = state.readingProgress?.[selectedBook.id] || 1;
          pdfContext = await extractPdfContextAroundPage(selectedBook.url, currentPage, null, 4000);
          setExtracting(false);
        }
        answer = await askStudyQuestion(question, selectedBook?.title || '', pdfContext, historyWithUser);
      }
      setMessages(prev => [...prev, { role: 'assistant', content: answer }]);
      dispatch({ type: 'ADD_AI_HISTORY', payload: { type: imgSnap ? 'image' : 'question', query: question || 'Image analysis', answer, bookId: selectedBook?.id } });
    } catch (e) {
      setExtracting(false);
      setMessages(prev => [...prev, { role: 'assistant', content: `Sorry, I couldn't process that. ${e.message}`, error: true }]);
    } finally {
      setLoading(false);
      setExtracting(false);
    }
  };

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: 'Chat cleared! How can I help you study today?' }]);
    setImagePreview(null);
  };

  const quickPrompts = [
    'Explain photosynthesis with examples',
    'What is machine learning?',
    'How does the TCP/IP model work?',
    'Summarize the causes of World War 1',
    "Explain Newton's laws of motion",
    'What are SOLID principles in programming?',
    "Explain Ohm's law with a real example",
    'What is DNA replication?',
  ];

  const loadingLabel = extracting ? 'Reading PDF…' : 'Thinking…';

  return (
    <div className="ai-page page-wrap fade-in">
      <div className="ai-page-layout">

        <div className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-left">
              <div className="ai-avatar"><Sparkles size={18} /></div>
              <div>
                <h2>AI Study Assistant</h2>
                <p>Text • Image • PDF • Diagrams</p>
              </div>
            </div>
            <div className="chat-header-actions">
              {state.books.length > 0 && (
                <select className="book-select" value={selectedBook?.id || ''}
                  onChange={e => setSelectedBook(state.books.find(b => b.id === e.target.value) || null)}>
                  <option value="">No book context</option>
                  {state.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                </select>
              )}
              <button className="btn-secondary chat-clear" onClick={clearChat}>
                <RotateCcw size={14} /> Clear
              </button>
            </div>
          </div>

          {selectedBook && (
            <div className="book-context-badge">
              <BookOpen size={13} />
              PDF Context active: <strong>{selectedBook.title}</strong>
              <span className="book-context-hint"> — I can read your book and explain topics directly</span>
            </div>
          )}

          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`message ${msg.role} ${msg.error ? 'error' : ''} fade-in`}>
                {msg.generatedImage && (
                  <div style={{ width: '100%', marginBottom: 10 }}>
                    <div style={{ position: 'relative', background: 'rgba(0,0,0,0.05)', borderRadius: 12, minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img
                        src={msg.generatedImage.url}
                        alt={msg.generatedImage.prompt}
                        style={{ width: '100%', borderRadius: 12, border: '1px solid rgba(0,0,0,0.1)', display: 'block' }}
                        onLoad={e => { e.target.style.opacity = 1; }}
                        onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
                      />
                      <div style={{ display: 'none', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 20, textAlign: 'center' }}>
                        <span style={{ fontSize: 32 }}>🖼️</span>
                        <p style={{ fontSize: 13, color: 'rgba(0,0,0,0.5)', margin: 0 }}>Image failed to load. Check your internet connection.</p>
                        <a href={msg.generatedImage.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#c8a96e' }}>Open image in browser</a>
                      </div>
                    </div>
                    <p style={{ fontSize: 11, color: 'rgba(0,0,0,0.4)', marginTop: 4, textAlign: 'center' }}>🎨 Generated: {msg.generatedImage.prompt}</p>
                  </div>
                )}
                <div className="message-avatar">
                  {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                </div>
                <div className="message-bubble">
                  {msg.image && <div className="message-image-wrap"><img src={msg.image} alt="uploaded" className="message-image" /></div>}
                  {msg.role === 'assistant' && !msg.error
                    ? <AIResponse content={msg.content} />
                    : <div className="message-content">{msg.content}</div>}
                </div>
              </div>
            ))}

            {loading && (
              <div className="message assistant fade-in">
                <div className="message-avatar"><Bot size={16} /></div>
                <div className="message-bubble">
                  <div className="ai-loading-label">{loadingLabel}</div>
                  <div className="typing-indicator"><span /><span /><span /></div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {imagePreview && (
            <div className="image-preview-bar">
              <img src={imagePreview.url} alt="preview" className="preview-thumb" />
              <div className="preview-info">
                <span className="preview-name">{imagePreview.name}</span>
                <span className="preview-hint">Image ready — add a question or just send</span>
              </div>
              <button className="preview-remove" onClick={removeImage} aria-label="Remove image"><X size={15} /></button>
            </div>
          )}

          <div className="chat-input-area" onDragOver={e => e.preventDefault()} onDrop={onDrop}>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFileChange} style={{ display: 'none' }} />
            <button className={`image-upload-btn ${imagePreview ? 'has-image' : ''}`}
              onClick={() => fileRef.current.click()} title="Upload image">
              <Image size={18} />
            </button>
            <textarea
              ref={inputRef}
              className="chat-input"
              placeholder={imagePreview
                ? 'Ask about this image, or just press send…'
                : selectedBook
                  ? `Ask about "${selectedBook.title}" — e.g. "explain section 3.1" or "what is figure 2?"…`
                  : 'Ask any study question, or upload an image'}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={2}
              disabled={loading}
            />
            <button className="chat-send" onClick={send} disabled={(!input.trim() && !imagePreview) || loading}>
              <Send size={18} />
            </button>
          </div>
        </div>

        <div className="ai-right-panel">
          <div className="image-upload-card card">
            <h3>Image Analysis</h3>
            <p>Upload a photo of:</p>
            <ul>
              <li>Textbook pages or chapters</li>
              <li>Diagrams, charts and graphs</li>
              <li>Handwritten notes</li>
              <li>Lab results or experiments</li>
              <li>Math problems and equations</li>
            </ul>
            <div className="image-drop-zone" onClick={() => fileRef.current.click()}
              onDragOver={e => e.preventDefault()} onDrop={onDrop}>
              <Upload size={20} />
              <span>Click or drag image here</span>
            </div>
          </div>

          <div className="quick-prompts-section card">
            <h3>Quick questions</h3>
            <div className="quick-prompts">
              {quickPrompts.map(p => (
                <button key={p} className="quick-prompt" onClick={() => { setInput(p); inputRef.current?.focus(); }}>{p}</button>
              ))}
            </div>
          </div>

          {selectedBook && (
            <div className="card" style={{ padding: '14px 16px', fontSize: 13 }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 13 }}>PDF Tips</h3>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
                <li>"Explain section 3.1"</li>
                <li>"What does figure 2.4 show?"</li>
                <li>"Summarize chapter 5"</li>
                <li>"What are the key points of topic 4.2?"</li>
              </ul>
            </div>
          )}

          {state.aiHistory.length > 0 && (
            <div className="ai-history-section card">
              <div className="ai-history-header">
                <h3>Recent</h3>
                <button className="ai-hist-clear-all" onClick={() => dispatch({ type: 'CLEAR_AI_HISTORY' })}>Clear all</button>
              </div>
              <div className="ai-history-list">
                {state.aiHistory.slice(0, 6).map((h, i) => (
                  <div key={i} className="ai-history-entry">
                    <span className="ai-hist-icon" onClick={() => setInput(h.query)}>{h.type === 'image' ? '📷' : '💬'}</span>
                    <span className="ai-hist-q" onClick={() => setInput(h.query)}>{h.query.slice(0, 60)}{h.query.length > 60 ? '…' : ''}</span>
                    <button className="ai-hist-remove" onClick={() => dispatch({ type: 'REMOVE_AI_HISTORY', payload: i })}>×</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}