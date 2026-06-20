import React, { useState } from 'react';
import { Layers, RotateCcw, ChevronLeft, ChevronRight, ArrowLeft, Shuffle, Download } from 'lucide-react';
import { generateFlashcards } from '../../utils/aiService';
import { useApp } from '../../context/AppContext';
import './Flashcards.css';

const DIFFICULTY_EMOJI = { easy: '🟢', medium: '🟡', hard: '🔴' };

export default function FlashcardsPage({ onBack }) {
  const { state } = useApp();
  const [step, setStep]               = useState('setup');
  const [topic, setTopic]             = useState('');
  const [numCards, setNumCards]       = useState(6);
  const [customNum, setCustomNum]     = useState('');
  const [difficulty, setDifficulty]   = useState('medium');
  const [selectedBook, setSelectedBook] = useState(null);
  const [cards, setCards]             = useState([]);
  const [current, setCurrent]         = useState(0);
  const [flipped, setFlipped]         = useState(false);
  const [known, setKnown]             = useState([]);
  const [error, setError]             = useState('');
  const [loading, setLoading]         = useState(false);

  const handlePreset = (n) => { setNumCards(n); setCustomNum(''); };

  const handleCustom = (e) => {
    const raw = e.target.value;
    setCustomNum(raw);
    const parsed = parseInt(raw);
    if (!isNaN(parsed) && parsed >= 1) setNumCards(parsed);
  };

  const effectiveNum = customNum !== ''
    ? (parseInt(customNum) >= 1 ? parseInt(customNum) : numCards)
    : numCards;

  const generate = async () => {
    if (!topic.trim()) { setError('Please enter a topic or paste some text.'); return; }
    setError('');
    setLoading(true);
    try {
      const result = await generateFlashcards(topic, selectedBook?.title, effectiveNum, difficulty);
      setCards(result);
      setCurrent(0);
      setFlipped(false);
      setKnown([]);
      setStep('cards');
    } catch (e) {
      setError('Failed to generate flashcards: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const shuffle = () => {
    setCards(c => [...c].sort(() => Math.random() - 0.5));
    setCurrent(0);
    setFlipped(false);
  };

  const next = () => {
    setFlipped(false);
    setTimeout(() => {
      if (current + 1 >= cards.length) setStep('done');
      else setCurrent(c => c + 1);
    }, 150);
  };

  const prev = () => {
    if (current > 0) {
      setFlipped(false);
      setTimeout(() => setCurrent(c => c - 1), 150);
    }
  };

  const markKnown = () => { setKnown(k => [...k, current]); next(); };

  const exportCards = () => {
    const text = cards.map((c, i) => `Card ${i + 1}\nQ: ${c.front}\nA: ${c.back}\n`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = 'flashcards.txt';
    a.click();
  };

  const resetToSetup = () => { setStep('setup'); setCustomNum(''); setNumCards(6); };

  return (
    <div className="flashcards-page page-wrap fade-in">

      {/* ── Header ── */}
      <div className="fc-header">
        <button className="btn-secondary" onClick={onBack}><ArrowLeft size={14} /> Back</button>
        <div className="fc-title">
          <Layers size={18} className="fc-icon" />
          <h1>Flashcard Generator</h1>
        </div>
      </div>

      {/* ── Setup ── */}
      {step === 'setup' && (
        <div className="fc-setup card">
          <h2>Create Flashcards</h2>
          <p>Enter a topic or paste text to generate study cards</p>
          {error && <div className="quiz-error">{error}</div>}
          <div className="quiz-form">

            <div className="form-group">
              <label>Topic or text</label>
              <textarea
                className="quiz-textarea"
                placeholder="e.g. 'Newton's laws' or paste a paragraph…"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                rows={4}
              />
            </div>

            {state.books.length > 0 && (
              <div className="form-group">
                <label>Book context (optional)</label>
                <select
                  className="quiz-select"
                  value={selectedBook?.id || ''}
                  onChange={e => setSelectedBook(state.books.find(b => b.id === e.target.value) || null)}
                >
                  <option value="">No book</option>
                  {state.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Number of cards</label>
              <div className="num-selector">
                {[4, 6, 8, 12].map(n => (
                  <button
                    key={n}
                    className={`num-btn ${numCards === n && customNum === '' ? 'active' : ''}`}
                    onClick={() => handlePreset(n)}
                  >{n}</button>
                ))}
                <div className="num-custom-wrap">
                  <input
                    type="number"
                    className={`num-custom-input ${customNum !== '' ? 'active' : ''}`}
                    min={1} max={9999}
                    placeholder="?"
                    value={customNum}
                    onChange={handleCustom}
                    title="Custom number of cards"
                  />
                </div>
              </div>
              <p className="num-hint">Pick a preset or type any number</p>
            </div>

            <div className="form-group">
              <label>Difficulty</label>
              <div className="difficulty-selector">
                {[
                  { value: 'easy',   label: '🟢 Easy',   desc: 'Basic recall' },
                  { value: 'medium', label: '🟡 Medium', desc: 'Understanding' },
                  { value: 'hard',   label: '🔴 Hard',   desc: 'Deep analysis' },
                ].map(d => (
                  <button
                    key={d.value}
                    className={`difficulty-btn difficulty-${d.value} ${difficulty === d.value ? 'active' : ''}`}
                    onClick={() => setDifficulty(d.value)}
                  >
                    {d.label}
                    <span className="difficulty-desc">{d.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <button className="btn-amber quiz-start" onClick={generate} disabled={loading}>
              {loading
                ? <><span className="spinner" /> Generating…</>
                : <><Layers size={15} /> Generate {effectiveNum} Cards</>
              }
            </button>

          </div>
        </div>
      )}

      {/* ── Cards viewer ── */}
      {step === 'cards' && cards.length > 0 && (
        <div className="fc-viewer">

          {/* Top bar */}
          <div className="fc-topbar">
            <span className="fc-counter">{current + 1} / {cards.length}</span>
            <div className="fc-actions">
              <button className="fc-btn" onClick={shuffle}><Shuffle size={13} /> Shuffle</button>
              <button className="fc-btn" onClick={exportCards}><Download size={13} /> Export</button>
              <button className="fc-btn" onClick={resetToSetup}><RotateCcw size={13} /> New</button>
            </div>
          </div>

          {/* Difficulty row */}
          <div className="fc-difficulty-row">
            {DIFFICULTY_EMOJI[difficulty]} {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} difficulty
          </div>

          {/* Progress */}
          <div className="fc-progress-bar">
            <div className="fc-progress-fill" style={{ width: `${((current + 1) / cards.length) * 100}%` }} />
          </div>

          {/* Card */}
          <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(f => !f)}>
            <div className="flashcard-inner">
              <div className="flashcard-front">
                <span className="card-label">Question</span>
                <p>{cards[current].front}</p>
                <span className="card-hint">Tap to reveal answer</span>
              </div>
              <div className="flashcard-back">
                <span className="card-label">Answer</span>
                <p>{cards[current].back}</p>
              </div>
            </div>
          </div>

          {/* Nav */}
          <div className="fc-nav">
            <button className="fc-nav-btn" onClick={prev} disabled={current === 0}>
              <ChevronLeft size={18} />
            </button>
            <div className="fc-judgement">
              <button className="fc-no" onClick={next}>Still Learning</button>
              <button className="fc-yes" onClick={markKnown}>Got It ✓</button>
            </div>
            <button className="fc-nav-btn" onClick={next}>
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Dots */}
          <div className="fc-dots">
            {cards.map((_, i) => (
              <div
                key={i}
                className={`fc-dot ${i === current ? 'active' : ''} ${known.includes(i) ? 'known' : ''}`}
                onClick={() => { setCurrent(i); setFlipped(false); }}
              />
            ))}
          </div>

        </div>
      )}

      {/* ── Done ── */}
      {step === 'done' && (
        <div className="fc-done card fade-in">
          <div className="result-icon"><Layers size={40} /></div>
          <h2>Session Complete!</h2>
          <div className="result-score">
            <span className="score-num">{known.length}</span>
            <span className="score-total"> / {cards.length} known</span>
          </div>
          <p className="result-msg">
            {known.length === cards.length
              ? '🎉 You know all the cards!'
              : `📚 Review ${cards.length - known.length} more card${cards.length - known.length !== 1 ? 's' : ''}`}
          </p>
          <div className="fc-done-btns">
            <button className="btn-secondary" onClick={() => { setCurrent(0); setFlipped(false); setKnown([]); setStep('cards'); }}>
              <RotateCcw size={14} /> Review Again
            </button>
            <button className="btn-amber" onClick={() => { resetToSetup(); setTopic(''); }}>
              New Cards
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
