import React, { useState, useEffect } from 'react';
import { X, Languages, Copy, Check, RefreshCw } from 'lucide-react';
import { translateText, LANGUAGES } from '../../utils/aiService';

export default function TranslatePanel({ selectedText, onClose }) {
  const [targetLang, setTargetLang] = useState('Bengali');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Auto-translate when text or language changes
  useEffect(() => {
    if (!selectedText) return;
    translate();
  }, [selectedText, targetLang]);

  const translate = async () => {
    if (!selectedText) return;
    setLoading(true);
    setError('');
    setResult('');
    try {
      const out = await translateText(selectedText, targetLang);
      setResult(out);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="translate-panel">
      <div className="translate-header">
        <div className="translate-title">
          <Languages size={16} />
          <span>Translate</span>
        </div>
        <button className="translate-close" onClick={onClose} aria-label="Close translate panel">
          <X size={16} />
        </button>
      </div>

      {/* Language selector */}
      <div className="translate-langs">
        <div className="translate-lang-box">
          <span className="lang-label">From</span>
          <span className="lang-value">Auto detect</span>
        </div>
        <div className="translate-arrow">⇄</div>
        <div className="translate-lang-box target">
          <span className="lang-label">To</span>
          <select
            className="lang-select"
            value={targetLang}
            onChange={e => setTargetLang(e.target.value)}
          >
            {LANGUAGES.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Source text */}
      <div className="translate-source">
        <div className="translate-box-label">Original</div>
        <div className="translate-source-text">
          {selectedText || 'Select text in the PDF to translate'}
        </div>
      </div>

      {/* Translation result */}
      <div className="translate-result">
        <div className="translate-box-label">
          Translation
          <div className="translate-actions">
            <button className="translate-action-btn" onClick={translate} title="Retry" disabled={loading}>
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
            </button>
            {result && (
              <button className="translate-action-btn" onClick={copy} title="Copy">
                {copied ? <Check size={13} /> : <Copy size={13} />}
              </button>
            )}
          </div>
        </div>

        {loading && (
          <div className="translate-loading">
            <span className="spinner" style={{ width: 20, height: 20 }} />
            <span>Translating…</span>
          </div>
        )}

        {error && !loading && (
          <div className="translate-error">{error}</div>
        )}

        {result && !loading && (
          <div className="translate-result-text">{result}</div>
        )}

        {!result && !loading && !error && (
          <div className="translate-placeholder">Translation will appear here</div>
        )}
      </div>
    </div>
  );
}
