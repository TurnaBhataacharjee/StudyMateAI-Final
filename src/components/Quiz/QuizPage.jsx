import React, { useState } from 'react';
import { Brain, ChevronRight, RotateCcw, CheckCircle, XCircle, Trophy, ArrowLeft, Loader } from 'lucide-react';
import { generateQuiz } from '../../utils/aiService';
import { useApp } from '../../context/AppContext';
import './Quiz.css';

export default function QuizPage({ onBack }) {
  const { state } = useApp();
  const [step, setStep]               = useState('setup');
  const [topic, setTopic]             = useState('');
  const [numQ, setNumQ]               = useState(5);
  const [customNum, setCustomNum]     = useState('');
  const [difficulty, setDifficulty]   = useState('medium');
  const [selectedBook, setSelectedBook] = useState(null);
  const [questions, setQuestions]     = useState([]);
  const [current, setCurrent]         = useState(0);
  const [selected, setSelected]       = useState(null);
  const [answers, setAnswers]         = useState([]);
  const [error, setError]             = useState('');

  const handlePreset = (n) => { setNumQ(n); setCustomNum(''); };

  const handleCustom = (e) => {
    const raw = e.target.value;
    setCustomNum(raw);
    const parsed = parseInt(raw);
    if (!isNaN(parsed) && parsed >= 1) setNumQ(parsed);
  };

  const effectiveNumQ = customNum !== ''
    ? (parseInt(customNum) >= 1 ? parseInt(customNum) : numQ)
    : numQ;

  const start = async () => {
    const trimmed = topic.trim();
    if (!trimmed) { setError('Please enter a topic or paste some text.'); return; }
    if (trimmed.length < 4) { setError('Topic too short. Try something like "Photosynthesis" or "World War 2".'); return; }
    setError('');
    setStep('loading');
    try {
      const qs = await generateQuiz(topic, selectedBook?.title, effectiveNumQ, difficulty);
      setQuestions(qs);
      setAnswers([]);
      setCurrent(0);
      setSelected(null);
      setStep('quiz');
    } catch (e) {
      setError('Failed to generate quiz: ' + e.message);
      setStep('setup');
    }
  };

  const choose = (option) => {
    if (selected) return;
    setSelected(option);
    setAnswers(a => [...a, {
      question: questions[current].question,
      selected: option,
      correct: questions[current].answer,
    }]);
  };

  const next = () => {
    if (current + 1 >= questions.length) setStep('result');
    else { setCurrent(c => c + 1); setSelected(null); }
  };

  const score = answers.filter(a => a.selected === a.correct).length;

  const diffLabel = difficulty === 'easy' ? '🟢 Easy' : difficulty === 'medium' ? '🟡 Medium' : '🔴 Hard';

  return (
    <div className="quiz-page page-wrap fade-in">

      {/* ── Header ── */}
      <div className="quiz-header">
        <button className="btn-secondary" onClick={onBack}><ArrowLeft size={14} /> Back</button>
        <div className="quiz-title">
          <Brain size={18} className="quiz-icon" />
          <h1>Quiz Generator</h1>
        </div>
      </div>

      {/* ── Setup ── */}
      {step === 'setup' && (
        <div className="quiz-setup card">
          <h2>Generate a Quiz</h2>
          <p>Paste text or enter a topic to generate questions</p>
          {error && <div className="quiz-error">{error}</div>}
          <div className="quiz-form">

            <div className="form-group">
              <label>Topic or paste text</label>
              <textarea
                className="quiz-textarea"
                placeholder="e.g. 'Photosynthesis' or paste a paragraph…"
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
              <label>Number of questions</label>
              <div className="num-selector">
                {[3, 5, 8, 10].map(n => (
                  <button
                    key={n}
                    className={`num-btn ${numQ === n && customNum === '' ? 'active' : ''}`}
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
                    title="Custom number of questions"
                  />
                </div>
              </div>
              <p className="num-hint">Pick a preset or type any number. Large counts are batched automatically.</p>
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

            <button className="btn-amber quiz-start" onClick={start}>
              <Brain size={15} /> Generate {effectiveNumQ} Questions
            </button>

          </div>
        </div>
      )}

      {/* ── Loading ── */}
      {step === 'loading' && (
        <div className="quiz-loading">
          <Loader size={36} className="spin" />
          <h3>Generating your quiz…</h3>
          <p>Creating {effectiveNumQ} question{effectiveNumQ !== 1 ? 's' : ''}{effectiveNumQ > 10 ? ' in batches' : ''}</p>
        </div>
      )}

      {/* ── Quiz ── */}
      {step === 'quiz' && questions.length > 0 && (
        <div className="quiz-card card">

          {/* Progress bar */}
          <div className="quiz-progress-bar">
            <div className="quiz-progress-fill" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
          </div>

          {/* Meta */}
          <div className="quiz-meta">
            <span>Q {current + 1}/{questions.length}</span>
            <span className={`difficulty-badge difficulty-${difficulty}`}>{diffLabel}</span>
            <span>{answers.filter(a => a.selected === a.correct).length} correct</span>
          </div>

          {/* Question */}
          <h2 className="quiz-question">{questions[current].question}</h2>

          {/* Options */}
          <div className="quiz-options">
            {questions[current].options.map((opt, i) => {
              let cls = 'quiz-option';
              if (selected) {
                if (opt === questions[current].answer) cls += ' correct';
                else if (opt === selected) cls += ' wrong';
                else cls += ' dimmed';
              }
              return (
                <button key={i} className={cls} onClick={() => choose(opt)}>
                  {selected && opt === questions[current].answer && <CheckCircle size={15} />}
                  {selected && opt === selected && opt !== questions[current].answer && <XCircle size={15} />}
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Explanation */}
          {selected && (
            <div className="quiz-explanation fade-in">
              <strong>{selected === questions[current].answer ? '✅ Correct!' : '❌ Incorrect'}</strong>
              <p>{questions[current].explanation}</p>
            </div>
          )}

          {/* Next */}
          {selected && (
            <button className="btn-amber quiz-next" onClick={next}>
              {current + 1 >= questions.length ? 'See Results' : 'Next Question'} <ChevronRight size={15} />
            </button>
          )}

        </div>
      )}

      {/* ── Result ── */}
      {step === 'result' && (
        <div className="quiz-result card fade-in">
          <div className="result-icon"><Trophy size={36} /></div>
          <h2>Quiz Complete!</h2>
          <div className="result-score">
            <span className="score-num">{score}</span>
            <span className="score-total">/{questions.length}</span>
          </div>
          <span className={`difficulty-badge difficulty-${difficulty}`} style={{ display: 'inline-block', marginBottom: '12px' }}>
            {diffLabel} difficulty
          </span>
          <p className="result-msg">
            {score === questions.length      ? '🎉 Perfect score!' :
             score >= questions.length * 0.7 ? '👍 Great job!' :
             score >= questions.length * 0.5 ? '📚 Keep studying!' : '💪 Review and try again!'}
          </p>
          <div className="result-breakdown">
            {answers.map((a, i) => (
              <div key={i} className={`result-item ${a.selected === a.correct ? 'correct' : 'wrong'}`}>
                {a.selected === a.correct ? <CheckCircle size={13} /> : <XCircle size={13} />}
                <span>{a.question.length > 70 ? a.question.slice(0, 70) + '…' : a.question}</span>
              </div>
            ))}
          </div>
          <button className="btn-amber" onClick={() => { setStep('setup'); setTopic(''); setCustomNum(''); setNumQ(5); }}>
            <RotateCcw size={14} /> New Quiz
          </button>
        </div>
      )}

    </div>
  );
}
