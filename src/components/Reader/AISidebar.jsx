import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
import { X, Sparkles, Send, Bot, User, Scissors, Image, Download, Trash2, BookOpen } from 'lucide-react';
import { askWithPdfContext, analyzeImage } from '../../utils/aiService';
import { extractPdfContextAroundPage, parseTopicRef } from '../../utils/pdfTextExtractor';
import { useApp } from '../../context/AppContext';

function AIResponse({ content }) {
  const lines = content.split('\n');
  return (
    <div className="ai-markdown">
      {lines.map((line, i) => {
        if (!line.trim()) return <br key={i} />;
        if (line.startsWith('### ')) return <p key={i} style={{ fontWeight: 700, margin: '8px 0 2px' }}>{line.slice(4)}</p>;
        if (line.startsWith('## '))  return <p key={i} style={{ fontWeight: 700, margin: '8px 0 2px' }}>{line.slice(3)}</p>;
        if (line.startsWith('# '))   return <p key={i} style={{ fontWeight: 700, margin: '8px 0 2px' }}>{line.slice(2)}</p>;
        if (line.startsWith('- ') || line.startsWith('• ')) return <p key={i} style={{ margin: '2px 0', paddingLeft: 12 }}>{'• ' + line.slice(2)}</p>;
        if (/^\d+\.\s/.test(line)) return <p key={i} style={{ margin: '2px 0', paddingLeft: 12 }}>{line}</p>;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} style={{ margin: '3px 0' }}>
            {parts.map((part, j) =>
              part.startsWith('**') && part.endsWith('**')
                ? <strong key={j}>{part.slice(2, -2)}</strong>
                : part
            )}
          </p>
        );
      })}
    </div>
  );
}

// Capture the canvas of a specific PDF page as base64 PNG
function capturePageCanvas(pageNum) {
  try {
    const pageEl = document.getElementById('pdf-page-' + pageNum);
    if (!pageEl) return null;
    const canvas = pageEl.querySelector('canvas');
    if (!canvas) return null;
    return canvas.toDataURL('image/png');
  } catch (e) {
    return null;
  }
}

const AISidebar = forwardRef(function AISidebar({ book, onClose, onStartSnip, numPages }, ref) {
  const { dispatch, state } = useApp();
  const [messages,    setMessages]    = useState([]);
  const [input,       setInput]       = useState('');
  const [loading,     setLoading]     = useState(false);
  const [imageQueue,  setImageQueue]  = useState(null);
  const [statusLabel, setStatusLabel] = useState('Thinking…');
  const fileRef = useRef(null);
  const endRef  = useRef(null);

  const currentPage = state.currentPage || 1;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const ask = async (questionText, imageDataUrl = null) => {
    const q = (questionText || input).trim();
    if ((!q && !imageDataUrl) || loading) return;
    setInput('');
    setImageQueue(null);

    const userMsg = { role: 'user', content: q || 'Please analyze this image.', image: imageDataUrl || null };
    const historyWithUser = [...messages, userMsg];
    setMessages(historyWithUser);
    setLoading(true);
    setStatusLabel('Thinking…');

    try {
      let answer;

      if (imageDataUrl) {
        // User explicitly uploaded/snipped an image
        setStatusLabel('Analyzing image…');
        const [meta, base64] = imageDataUrl.split(',');
        const mimeType = meta.match(/:(.*?);/)[1];
        answer = await analyzeImage(base64, mimeType, q || 'Describe and explain this image in detail.');

      } else {
        // ALWAYS try both: capture page visually + extract text
        setStatusLabel('Capturing page…');
        const pageSnapshot = capturePageCanvas(currentPage);

        setStatusLabel('Reading PDF…');
        let pdfContext = '';
        const topicRef = parseTopicRef(q);
        if (book?.url) {
          pdfContext = await extractPdfContextAroundPage(book.url, currentPage, numPages, 3000);
        }

        if (pageSnapshot) {
          // Best path: send the actual page image to vision AI
          // Include any extracted text as additional context in the prompt
          setStatusLabel('Analyzing page…');
          const [meta, base64] = pageSnapshot.split(',');
          const mimeType = meta.match(/:(.*?);/)[1];

          // Build a rich prompt combining the user question + text context
          let visionPrompt = q;
          if (book?.title) visionPrompt += '\n\nBook: "' + book.title + '", Page ' + currentPage;
          if (pdfContext && pdfContext.trim()) {
            visionPrompt += '\n\nExtracted text from this page:\n' + pdfContext.slice(0, 1500);
          }
          visionPrompt += '\n\nPlease analyze the page image and explain everything you see — including all diagrams, flowcharts, boxes, arrows, labels, and text. Give a thorough explanation.';

          answer = await analyzeImage(base64, mimeType, visionPrompt);

        } else {
          // Canvas not available (e.g. page not yet rendered) — fall back to text only
          setStatusLabel('Thinking…');
          answer = await askWithPdfContext(q, book?.title || '', pdfContext, currentPage, topicRef, historyWithUser);
        }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: answer }]);
      dispatch({
        type: 'ADD_AI_HISTORY',
        payload: { type: imageDataUrl ? 'image' : 'question', query: q || 'Image analysis', answer, bookId: book?.id },
      });
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error: ' + e.message, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) { alert('Image too large (max 10MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => setImageQueue({ dataUrl: reader.result, name: file.name });
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const receiveSnip = useCallback((dataUrl) => { setImageQueue({ dataUrl, name: 'Snipped region' }); }, []);

  const downloadImage = (dataUrl, name) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = (name || 'snip') + '-' + Date.now() + '.png';
    a.click();
  };

  useImperativeHandle(ref, () => ({ sendMessage: (text) => ask(text), receiveSnip }));

  const suggestions = ['Explain this page', 'Describe this diagram', 'What are the key points?', 'Give a real-world example'];

  return (
    <div className="reader-sidebar ai-sidebar fade-in">
      <div className="sidebar-header">
        <div className="ai-sidebar-title">
          <Sparkles size={16} className="ai-icon" />
          <span>AI Assistant</span>
          {book?.title && (
            <span className="ai-book-badge" title={book.title}>
              <BookOpen size={11} /> {book.title.slice(0, 18)}{book.title.length > 18 ? '…' : ''}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {messages.length > 0 && (
            <button className="sidebar-close" onClick={() => setMessages([])}
              title="Clear chat" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6 }}>
              Clear
            </button>
          )}
          <button className="sidebar-close" onClick={onClose} aria-label="Close AI assistant"><X size={16} /></button>
        </div>
      </div>

      <div className="ai-image-toolbar">
        <button className="ai-img-tool-btn" onClick={() => fileRef.current.click()} title="Upload image">
          <Image size={14} /> Upload
        </button>
        <button className="ai-img-tool-btn snip" onClick={onStartSnip} title="Snip part of the PDF">
          <Scissors size={14} /> Snip PDF
        </button>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
      </div>

      {imageQueue && (
        <div className="ai-image-preview">
          <img src={imageQueue.dataUrl} alt="preview" className="ai-preview-img" />
          <div className="ai-preview-actions">
            <span className="ai-preview-name">{imageQueue.name}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="ai-preview-btn" onClick={() => downloadImage(imageQueue.dataUrl, imageQueue.name)} title="Save"><Download size={13} /></button>
              <button className="ai-preview-btn danger" onClick={() => setImageQueue(null)} title="Remove"><Trash2 size={13} /></button>
            </div>
          </div>
          <div className="ai-preview-hint">Add a question or send directly to analyze</div>
        </div>
      )}

      <div className="sidebar-content ai-content">
        {messages.length === 0 && !loading && !imageQueue && (
          <div className="ai-welcome">
            <div className="ai-welcome-icon"><Sparkles size={24} /></div>
            <p>Ask anything about this page. I can see the full page including diagrams, flowcharts, and figures.</p>
            <div className="ai-suggestions">
              {suggestions.map(s => <button key={s} className="ai-suggestion" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={'ai-chat-msg ' + msg.role + (msg.error ? ' error' : '')}>
            <div className="ai-chat-avatar">{msg.role === 'assistant' ? <Bot size={13} /> : <User size={13} />}</div>
            <div className="ai-chat-bubble">
              {msg.image && <img src={msg.image} alt="sent" className="ai-msg-image" />}
              {msg.role === 'assistant' && !msg.error ? <AIResponse content={msg.content} /> : msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="ai-chat-msg assistant">
            <div className="ai-chat-avatar"><Bot size={13} /></div>
            <div className="ai-chat-bubble">
              <div className="ai-loading-label">{statusLabel}</div>
              <div className="typing-indicator"><span /><span /><span /></div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="ai-input-area">
        <textarea
          className="ai-input"
          placeholder={imageQueue ? 'Ask about this image, or just send…' : 'Ask anything — diagrams, flowcharts, text, sections…'}
          value={input}
          onChange={e => setInput(e.target.value)}
          rows={2}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input, imageQueue?.dataUrl); } }}
          disabled={loading}
        />
        <button className="ai-send" onClick={() => ask(input, imageQueue?.dataUrl)}
          disabled={(!input.trim() && !imageQueue) || loading}>
          <Send size={15} />
        </button>
      </div>
    </div>
  );
});

export default AISidebar;
