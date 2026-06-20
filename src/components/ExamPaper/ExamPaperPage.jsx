import React, { useState, useRef, useCallback } from 'react';
import {
  FileText, ArrowLeft, Loader, Download, Plus, Trash2,
  ChevronDown, ChevronUp, Eye, EyeOff, RefreshCw,
  ClipboardList, Image, X, Globe, Edit3, CheckCircle,
  Upload, Sparkles, Send, AlertCircle, GalleryHorizontal
} from 'lucide-react';
import { generateExamPaper, modifyExamPaper, extractTopicFromImage, fileToBase64, LANGUAGES } from '../../utils/aiService';
import { useApp } from '../../context/AppContext';
import './ExamPaper.css';

/* ─── Constants ─────────────────────────────────────────────── */

const QUESTION_TYPES = [
  { key: 'mcq',       label: 'MCQ',            desc: '4-option multiple choice',   defaultCount: 10, defaultMarks: 1  },
  { key: 'short',     label: 'Short Answer',   desc: '2–4 sentence answers',       defaultCount: 5,  defaultMarks: 4  },
  { key: 'long',      label: 'Long Answer',    desc: 'Detailed essay-style',       defaultCount: 2,  defaultMarks: 10 },
  { key: 'fillblank', label: 'Fill in Blank',  desc: 'Complete the sentence',      defaultCount: 8,  defaultMarks: 1  },
  { key: 'truefalse', label: 'True / False',   desc: 'Identify correct statement', defaultCount: 5,  defaultMarks: 1  },
];

const DIFFICULTIES = [
  { value: 'easy',   label: '🟢 Easy',   desc: 'Basic recall'    },
  { value: 'medium', label: '🟡 Medium', desc: 'Understanding'   },
  { value: 'hard',   label: '🔴 Hard',   desc: 'Deep analysis'   },
  { value: 'mix',    label: '🔀 Mix',    desc: 'All levels blend' },
];

const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];
const ALL_LANGUAGES = ['English', ...LANGUAGES];
const MAX_IMAGES = 6;

/* ─── Helpers ───────────────────────────────────────────────── */

function totalMarks(sections) {
  return sections.reduce((sum, s) => sum + s.count * s.marks, 0);
}
function diffBadgeClass(d) {
  if (d === 'easy')   return 'ep-badge ep-badge--easy';
  if (d === 'medium') return 'ep-badge ep-badge--medium';
  if (d === 'hard')   return 'ep-badge ep-badge--hard';
  return 'ep-badge ep-badge--mix';
}
function diffLabel(d) {
  return DIFFICULTIES.find(x => x.value === d)?.label || d;
}

/* ─── PDF Download ──────────────────────────────────────────── */

function downloadPaper(paper, showAnswers) {
  const subject   = paper.subject   || 'Exam Paper';
  const totalTime = paper.timeLimit || '—';
  const total     = paper.totalMarks || 0;
  const diffStr   = diffLabel(paper.difficulty);
  const lang      = paper.language || 'English';

  let sectionsHtml = '';
  (paper.sections || []).forEach((sec, si) => {
    const letter = SECTION_LETTERS[si] || String(si + 1);
    const sectionTotal = sec.questions.length * sec.marksEach;
    sectionsHtml += `<div class="section-block"><h3>Section ${letter} — ${sec.type}<span class="sec-meta">(${sec.questions.length} × ${sec.marksEach} = ${sectionTotal} marks)</span></h3>`;
    sec.questions.forEach((q, qi) => {
      const num = qi + 1;
      sectionsHtml += `<div class="q-item">`;
      if (sec.typeKey === 'mcq' && q.options) {
        sectionsHtml += `<p class="q-text"><strong>${num}.</strong> ${q.question}</p><ul class="options">`;
        q.options.forEach(opt => { sectionsHtml += `<li>${opt}</li>`; });
        sectionsHtml += `</ul>`;
        if (showAnswers && q.answer) {
          sectionsHtml += `<p class="answer">Answer: ${q.answer}</p>`;
          if (q.explanation) sectionsHtml += `<p class="explanation">${q.explanation}</p>`;
        }
      } else if (sec.typeKey === 'fillblank') {
        sectionsHtml += `<p class="q-text"><strong>${num}.</strong> ${q.question}</p>`;
        if (showAnswers && q.answer) sectionsHtml += `<p class="answer">Answer: ${q.answer}</p>`;
      } else if (sec.typeKey === 'truefalse') {
        sectionsHtml += `<p class="q-text"><strong>${num}.</strong> ${q.question} &nbsp;<span class="tf-box">True / False</span></p>`;
        if (showAnswers && q.answer) sectionsHtml += `<p class="answer">Answer: ${q.answer}</p>`;
      } else {
        sectionsHtml += `<p class="q-text"><strong>${num}.</strong> ${q.question}</p>`;
        const lines = sec.marksEach >= 8 ? 8 : sec.marksEach >= 4 ? 4 : 2;
        if (!showAnswers) { for (let i = 0; i < lines; i++) sectionsHtml += `<div class="ans-line"></div>`; }
        else if (q.answer) sectionsHtml += `<p class="answer">${q.answer}</p>`;
      }
      if (showAnswers && q.marks) sectionsHtml += `<p class="marks-note">[${q.marks} marks]</p>`;
      sectionsHtml += `</div>`;
    });
    sectionsHtml += `</div>`;
  });

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${subject}</title>
<style>
  body{font-family:'Times New Roman',Times,serif;font-size:12pt;color:#111;margin:0;padding:0;background:#fff}
  .page{max-width:740px;margin:0 auto;padding:28px 36px 40px}
  h1{font-size:18pt;text-align:center;margin-bottom:4px}
  .meta-row{text-align:center;font-size:10pt;color:#444;margin-bottom:6px}
  .meta-row span{margin:0 12px}
  .divider{border:none;border-top:2px solid #111;margin:10px 0 18px}
  .instructions{font-size:10pt;margin-bottom:18px;border:1px solid #bbb;padding:8px 14px;background:#fafafa}
  .section-block{margin-bottom:28px}
  .section-block h3{font-size:13pt;margin-bottom:12px;border-bottom:1px solid #bbb;padding-bottom:4px}
  .sec-meta{font-size:10pt;font-weight:normal;color:#555;margin-left:8px}
  .q-item{margin-bottom:16px}
  .q-text{margin:0 0 6px;line-height:1.5}
  .options{margin:4px 0 0 20px;padding:0;list-style:none}
  .options li{margin-bottom:3px;font-size:11pt}
  .ans-line{border-bottom:1px solid #bbb;margin:6px 0;min-height:22px}
  .tf-box{border:1px solid #666;padding:1px 6px;font-size:10pt;border-radius:3px}
  .answer{color:#006600;font-weight:bold;margin:4px 0 2px;font-size:11pt}
  .explanation{color:#444;font-style:italic;font-size:10pt;margin:0}
  .marks-note{color:#888;font-size:9.5pt;margin:2px 0 0;text-align:right}
  @media print{body{margin:0}.page{padding:14px 18px}}
</style></head><body><div class="page">
  <h1>${subject}</h1>
  <div class="meta-row">
    <span><strong>Total Marks:</strong> ${total}</span>
    <span><strong>Time:</strong> ${totalTime} minutes</span>
    <span><strong>Difficulty:</strong> ${diffStr}</span>
    <span><strong>Language:</strong> ${lang}</span>
    ${showAnswers ? '<span style="color:#006600"><strong>★ Answer Key</strong></span>' : ''}
  </div>
  <hr class="divider"/>
  <div class="instructions"><p><strong>Instructions:</strong> Answer <strong>all</strong> questions. Total marks: <strong>${total}</strong>. Time allowed: <strong>${totalTime} minutes</strong>.</p></div>
  ${sectionsHtml}
</div><script>window.onload=()=>window.print();<\/script></body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, '_blank');
  if (!win) { const a = document.createElement('a'); a.href = url; a.download = `${subject.replace(/\s+/g,'_')}.html`; a.click(); }
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ─── Sub-components ─────────────────────────────────────────── */

function Stepper({ label, value, min, max, onChange }) {
  return (
    <div className="ep-stepper">
      <span className="ep-stepper-label">{label}</span>
      <div className="ep-stepper-controls">
        <button className="ep-stepper-btn" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>−</button>
        <input type="number" className="ep-stepper-input" value={value} min={min} max={max}
          onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v)) onChange(Math.min(max, Math.max(min, v))); }} />
        <button className="ep-stepper-btn" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>+</button>
      </div>
    </div>
  );
}

function SectionRow({ sec, index, onChange, onRemove, canRemove }) {
  return (
    <div className="ep-section-row">
      <div className="ep-section-top">
        <span className="ep-section-letter">Section {SECTION_LETTERS[index] || index + 1}</span>
        <select className="ep-mini-select" value={sec.typeKey}
          onChange={e => { const t = QUESTION_TYPES.find(x => x.key === e.target.value); onChange({ ...sec, typeKey: e.target.value, marks: t.defaultMarks }); }}>
          {QUESTION_TYPES.map(t => <option key={t.key} value={t.key}>{t.label} — {t.desc}</option>)}
        </select>
        {canRemove && <button className="ep-remove-btn" onClick={onRemove} title="Remove section"><Trash2 size={13} /></button>}
      </div>
      <div className="ep-section-bottom">
        <Stepper label="No. of Questions" value={sec.count} min={1} max={30} onChange={v => onChange({ ...sec, count: v })} />
        <Stepper label="Marks each" value={sec.marks} min={1} max={20} onChange={v => onChange({ ...sec, marks: v })} />
        <div className="ep-section-subtotal-box">
          <span className="ep-section-subtotal-num">{sec.count * sec.marks}</span>
          <span className="ep-section-subtotal-label">marks</span>
        </div>
      </div>
    </div>
  );
}

function ModifyPanel({ paper, onModified }) {
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const QUICK_PROMPTS = [
    'Make questions harder', 'Add 5 more MCQ questions',
    'Replace long answers with short answers', 'Make it easier for beginners',
    'Translate to Bengali', 'Reduce to 30 marks total',
  ];

  const submit = async (text) => {
    const inst = (text || instruction).trim();
    if (!inst) return;
    setError(''); setLoading(true);
    try {
      const modified = await modifyExamPaper(paper, inst);
      onModified(modified);
      setInstruction('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="ep-modify-panel">
      <div className="ep-modify-header"><Edit3 size={14} /><span>Modify this paper</span></div>
      <div className="ep-quick-prompts">
        {QUICK_PROMPTS.map(p => (
          <button key={p} className="ep-quick-chip" onClick={() => submit(p)} disabled={loading}>{p}</button>
        ))}
      </div>
      <div className="ep-modify-input-row">
        <input className="ep-input ep-modify-input"
          placeholder="Or type your own instruction… e.g. 'Translate to Hindi and add 3 fill-in-the-blank'"
          value={instruction} onChange={e => setInstruction(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && submit()} disabled={loading} />
        <button className="btn-amber ep-send-btn" onClick={() => submit()} disabled={loading || !instruction.trim()}>
          {loading ? <Loader size={14} className="spin" /> : <Send size={14} />}
        </button>
      </div>
      {error && <p className="ep-error" style={{ marginTop: '8px' }}>{error}</p>}
    </div>
  );
}

function PaperCard({ paper, index, onDelete, onReplace }) {
  const [open, setOpen]             = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [showModify, setShowModify]   = useState(false);

  return (
    <div className="ep-paper-card card fade-in">
      <div className="ep-paper-header" onClick={() => setOpen(v => !v)}>
        <div className="ep-paper-header-left">
          <ClipboardList size={16} className="ep-paper-icon" />
          <div>
            <h3 className="ep-paper-title">{paper.subject}</h3>
            <span className="ep-paper-meta">
              {paper.totalMarks} marks · {paper.timeLimit} min ·{' '}
              <span className={diffBadgeClass(paper.difficulty)}>{diffLabel(paper.difficulty)}</span>
              {paper.language && paper.language !== 'English' && (
                <span className="ep-badge ep-badge--lang"> 🌐 {paper.language}</span>
              )}
            </span>
          </div>
        </div>
        <div className="ep-paper-header-right">
          <button className="btn-secondary ep-action-btn" onClick={e => { e.stopPropagation(); setShowModify(v => !v); }}>
            <Edit3 size={13} /> {showModify ? 'Close' : 'Modify'}
          </button>
          <button className="btn-secondary ep-action-btn" onClick={e => { e.stopPropagation(); setShowAnswers(v => !v); }}>
            {showAnswers ? <EyeOff size={13} /> : <Eye size={13} />}
            {showAnswers ? 'Hide Key' : 'Answer Key'}
          </button>
          <button className="btn-amber ep-action-btn" onClick={e => { e.stopPropagation(); downloadPaper(paper, showAnswers); }}>
            <Download size={13} /> Download
          </button>
          <button className="ep-remove-btn" onClick={e => { e.stopPropagation(); onDelete(index); }} title="Delete paper" aria-label="Delete paper">
            <Trash2 size={13} />
          </button>
          {open ? <ChevronUp size={16} className="ep-chevron" /> : <ChevronDown size={16} className="ep-chevron" />}
        </div>
      </div>

      {showModify && (
        <div className="ep-modify-wrap fade-in">
          <ModifyPanel paper={paper} onModified={(modified) => { onReplace(index, modified); setShowModify(false); }} />
        </div>
      )}

      {open && (
        <div className="ep-paper-body fade-in">
          {(paper.sections || []).map((sec, si) => (
            <div key={si} className="ep-preview-section">
              <h4 className="ep-preview-section-title">
                Section {SECTION_LETTERS[si] || si + 1} — {sec.type}
                <span className="ep-preview-marks">({sec.questions.length} × {sec.marksEach} = {sec.questions.length * sec.marksEach} marks)</span>
              </h4>
              {sec.questions.map((q, qi) => (
                <div key={qi} className="ep-preview-q">
                  <p className="ep-preview-q-text"><strong>{qi + 1}.</strong> {q.question}</p>
                  {sec.typeKey === 'mcq' && q.options && (
                    <ul className="ep-preview-options">
                      {q.options.map((opt, oi) => (
                        <li key={oi} className={showAnswers && opt === q.answer ? 'ep-correct-opt' : ''}>{opt}</li>
                      ))}
                    </ul>
                  )}
                  {sec.typeKey === 'truefalse' && <span className="ep-tf-box">True &nbsp;/&nbsp; False</span>}
                  {showAnswers && q.answer && (
                    <p className="ep-answer-line">
                      <strong>Answer:</strong> {q.answer}
                      {q.explanation && <span className="ep-explanation"> — {q.explanation}</span>}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Multi-Image Upload Zone ────────────────────────────────── */

function MultiImageUploadZone({ images, onAddFiles, onRemove, disabled }) {
  const inputRef  = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback((files) => {
    const valid = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (valid.length) onAddFiles(valid);
  }, [onAddFiles]);

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const canAdd = images.length < MAX_IMAGES;

  return (
    <div className="ep-multi-image-zone">
      {/* Thumbnails grid */}
      {images.length > 0 && (
        <div className="ep-image-grid">
          {images.map((img, i) => (
            <div key={i} className={`ep-image-tile ep-image-tile--${img.status}`}>
              <img src={img.preview} alt={`upload ${i + 1}`} className="ep-tile-thumb" />
              <div className="ep-tile-overlay">
                {img.status === 'analyzing' && (
                  <span className="ep-tile-status ep-tile-status--loading">
                    <Loader size={11} className="spin" /> Analyzing…
                  </span>
                )}
                {img.status === 'done' && (
                  <span className="ep-tile-status ep-tile-status--done">
                    <CheckCircle size={11} /> {img.topic || img.subject || 'Extracted'}
                  </span>
                )}
                {img.status === 'error' && (
                  <span className="ep-tile-status ep-tile-status--error">
                    <AlertCircle size={11} /> Manual fill
                  </span>
                )}
              </div>
              <button
                className="ep-tile-remove"
                onClick={() => onRemove(i)}
                disabled={disabled}
                title="Remove image"
                aria-label="Remove image"
              >
                <X size={11} />
              </button>
            </div>
          ))}

          {/* Add more button (inline in grid) */}
          {canAdd && (
            <button
              className="ep-tile-add-more"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              title="Add more images"
            >
              <Plus size={18} />
              <span>Add more</span>
            </button>
          )}
        </div>
      )}

      {/* Drop zone — only shown when no images yet */}
      {images.length === 0 && (
        <div
          className={`ep-image-drop-zone ${dragOver ? 'dragover' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={22} className="ep-drop-icon" />
          <p className="ep-drop-text">Drop book chapter / topic images here</p>
          <p className="ep-drop-sub">or <span className="ep-drop-link">click to browse</span> · up to {MAX_IMAGES} images · PNG, JPG, WEBP</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={e => handleFiles(e.target.files)}
      />

      {images.length > 0 && (
        <p className="ep-image-hint">
          <GalleryHorizontal size={12} /> {images.length} image{images.length !== 1 ? 's' : ''} uploaded
          {images.some(i => i.status === 'done') && ' · Topics merged into Subject & Topic fields'}
          {canAdd && ` · ${MAX_IMAGES - images.length} more allowed`}
        </p>
      )}
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */

export default function ExamPaperPage({ onBack }) {
  const { state } = useApp();

  // Form state
  const [subject,      setSubject]      = useState('');
  const [topic,        setTopic]        = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [timeLimit,    setTimeLimit]    = useState(60);
  const [difficulty,   setDifficulty]   = useState('medium');
  const [language,     setLanguage]     = useState('English');
  const [sections,     setSections]     = useState([{ typeKey: 'mcq', count: 5, marks: 1 }]);

  // Multi-image state: [{ file, preview, status, subject, topic }]
  const [uploadedImages, setUploadedImages] = useState([]);

  // App state
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [papers,     setPapers]     = useState([]);
  const [loadingMsg, setLoadingMsg] = useState('');

  const papersRef = useRef(null);

  /* ── Multi-image handlers ── */

  const analyzeAndMerge = async (file, index) => {
    try {
      const { base64, mimeType } = await fileToBase64(file);
      const result = await extractTopicFromImage(base64, mimeType);

      setUploadedImages(prev => prev.map((img, i) =>
        i === index
          ? { ...img, status: 'done', subject: result.subject || '', topic: result.topic || '' }
          : img
      ));

      // Merge extracted fields into form: set if currently empty, else append
      if (result.subject) {
        setSubject(prev => prev.trim() ? prev : result.subject);
      }
      if (result.topic) {
        setTopic(prev => {
          if (!prev.trim()) return result.topic;
          // Avoid duplicates
          if (prev.toLowerCase().includes(result.topic.toLowerCase())) return prev;
          return prev + ', ' + result.topic;
        });
      }
    } catch (e) {
      setUploadedImages(prev => prev.map((img, i) =>
        i === index ? { ...img, status: 'error' } : img
      ));
    }
  };

  const handleAddFiles = useCallback((files) => {
    setError('');
    setUploadedImages(prev => {
      const slots = MAX_IMAGES - prev.length;
      const toAdd = files.slice(0, slots);
      const newEntries = toAdd.map(file => ({
        file,
        preview: URL.createObjectURL(file),
        status: 'analyzing',
        subject: '',
        topic: '',
      }));
      const startIndex = prev.length;
      // Kick off analysis for each new file
      newEntries.forEach((_, i) => {
        analyzeAndMerge(toAdd[i], startIndex + i);
      });
      return [...prev, ...newEntries];
    });
  }, []);

  const handleRemoveImage = (index) => {
    setUploadedImages(prev => {
      URL.revokeObjectURL(prev[index]?.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const anyAnalyzing = uploadedImages.some(img => img.status === 'analyzing');

  /* ── Section helpers ── */
  const updateSection = (i, val) => setSections(s => s.map((x, idx) => idx === i ? val : x));
  const removeSection = (i)      => setSections(s => s.filter((_, idx) => idx !== i));
  const addSection    = () => {
    if (sections.length >= 5) return;
    const used = sections.map(s => s.typeKey);
    const next = QUESTION_TYPES.find(t => !used.includes(t.key)) || QUESTION_TYPES[0];
    setSections(s => [...s, { typeKey: next.key, count: next.defaultCount, marks: next.defaultMarks }]);
  };

  /* ── Generate ── */
  const generate = async () => {
    const trimTopic   = topic.trim();
    const trimSubject = subject.trim();
    if (!trimTopic && !trimSubject) { setError('Please enter a subject/topic or upload an image.'); return; }
    if (sections.length === 0)      { setError('Add at least one section.'); return; }

    setError('');
    setLoading(true);
    setLoadingMsg('Preparing your exam paper…');

    try {
      const msgs = ['Crafting questions…', 'Building sections…', 'Checking difficulty…', 'Finalising paper…'];
      let mi = 0;
      const ticker = setInterval(() => { mi = (mi + 1) % msgs.length; setLoadingMsg(msgs[mi]); }, 2200);

      const paper = await generateExamPaper({
        subject:   trimSubject || trimTopic,
        topic:     trimTopic   || trimSubject,
        bookTitle: selectedBook?.title || '',
        sections, difficulty, timeLimit, language,
      });

      clearInterval(ticker);
      setPapers(prev => [paper, ...prev]);
      setTimeout(() => papersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (e) {
      setError('Failed to generate paper: ' + e.message);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  };

  const deletePaper  = (index) => setPapers(prev => prev.filter((_, i) => i !== index));
  const replacePaper = (index, modified) => setPapers(prev => prev.map((p, i) => i === index ? { ...modified, generatedAt: new Date().toISOString() } : p));

  const totalM = totalMarks(sections);

  return (
    <div className="ep-page page-wrap fade-in">

      {/* Header */}
      <div className="ep-header">
        <button className="btn-secondary" onClick={onBack}><ArrowLeft size={14} /> Back</button>
        <div className="ep-title">
          <FileText size={18} className="ep-title-icon" />
          <h1>Exam Paper Generator</h1>
        </div>
      </div>

      {/* Setup card */}
      <div className="ep-setup card">
        <h2>Generate a Question Paper</h2>
        <p>Configure your exam and generate as many papers as you need</p>

        {error && <div className="ep-error">{error}</div>}

        <div className="ep-form">

          {/* ── Multi-image upload ── */}
          <div className="form-group">
            <label className="ep-label-with-icon">
              <Image size={14} /> Upload topic / chapter images
              <span className="ep-optional"> (optional · up to {MAX_IMAGES} · auto-fills subject & topic)</span>
            </label>
            <MultiImageUploadZone
              images={uploadedImages}
              onAddFiles={handleAddFiles}
              onRemove={handleRemoveImage}
              disabled={loading}
            />
          </div>

          {/* Subject + Topic */}
          <div className="ep-row-2">
            <div className="form-group">
              <label>Subject name</label>
              <input className="ep-input" placeholder="e.g. Biology, History, Physics…"
                value={subject} onChange={e => setSubject(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Topic / Chapter</label>
              <input className="ep-input" placeholder="e.g. Photosynthesis, World War 2…"
                value={topic} onChange={e => setTopic(e.target.value)} />
            </div>
          </div>

          {/* Language */}
          <div className="form-group">
            <label className="ep-label-with-icon"><Globe size={14} /> Question paper language</label>
            <div className="ep-lang-grid">
              {ALL_LANGUAGES.map(lang => (
                <button key={lang} className={`ep-lang-btn ${language === lang ? 'active' : ''}`} onClick={() => setLanguage(lang)}>
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Book context */}
          {state.books?.length > 0 && (
            <div className="form-group">
              <label>Book context <span className="ep-optional">(optional)</span></label>
              <select className="ep-select" value={selectedBook?.id || ''}
                onChange={e => setSelectedBook(state.books.find(b => b.id === e.target.value) || null)}>
                <option value="">No book — use topic only</option>
                {state.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
            </div>
          )}

          {/* Difficulty */}
          <div className="form-group">
            <label>Difficulty level</label>
            <div className="difficulty-selector">
              {DIFFICULTIES.map(d => (
                <button key={d.value} className={`difficulty-btn difficulty-${d.value} ${difficulty === d.value ? 'active' : ''}`} onClick={() => setDifficulty(d.value)}>
                  {d.label}<span className="difficulty-desc">{d.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Time limit */}
          <div className="form-group">
            <label>Time limit (minutes)</label>
            <div className="ep-time-row">
              {[30, 45, 60, 90, 120, 180].map(t => (
                <button key={t} className={`num-btn ${timeLimit === t ? 'active' : ''}`} onClick={() => setTimeLimit(t)}>{t}</button>
              ))}
              <input type="number" className={`num-custom-input ${![30,45,60,90,120,180].includes(timeLimit) ? 'active' : ''}`}
                min={10} max={300} placeholder="?"
                value={![30,45,60,90,120,180].includes(timeLimit) ? timeLimit : ''}
                onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v) && v >= 1) setTimeLimit(v); }} />
            </div>
          </div>

          {/* Sections */}
          <div className="form-group">
            <div className="ep-sections-header">
              <label>Question sections</label>
              <span className="ep-total-marks">Total: {totalM} marks</span>
            </div>
            <div className="ep-sections-list">
              {sections.map((sec, i) => (
                <SectionRow key={i} index={i} sec={sec}
                  onChange={val => updateSection(i, val)}
                  onRemove={() => removeSection(i)}
                  canRemove={sections.length > 1} />
              ))}
            </div>
            {sections.length < 5 && (
              <button className="ep-add-section-btn" onClick={addSection}><Plus size={13} /> Add section</button>
            )}
            <p className="num-hint">Up to 5 sections. Mix MCQ, short answer, long answer, fill-in-blank, and true/false.</p>
          </div>

          {/* Generate button */}
          <button className="btn-amber ep-generate-btn" onClick={generate} disabled={loading || anyAnalyzing}>
            {loading
              ? <><Loader size={15} className="spin" /> {loadingMsg}</>
              : anyAnalyzing
              ? <><Loader size={15} className="spin" /> Analysing images…</>
              : <><Sparkles size={15} /> Generate Exam Paper ({totalM} marks) · {language}</>
            }
          </button>

          {papers.length > 0 && !loading && (
            <button className="ep-regenerate-btn" onClick={generate}>
              <RefreshCw size={13} /> Generate another paper with same settings
            </button>
          )}
        </div>
      </div>

      {/* Papers list */}
      {papers.length > 0 && (
        <div className="ep-papers-section" ref={papersRef}>
          <div className="ep-papers-heading">
            <h2>Your Papers <span className="ep-paper-count">{papers.length}</span></h2>
            <p>Click any paper to preview · toggle Answer Key · Modify · download as PDF</p>
          </div>
          <div className="ep-papers-list">
            {papers.map((paper, i) => (
              <PaperCard key={i} paper={paper} index={i} onDelete={deletePaper} onReplace={replacePaper} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
