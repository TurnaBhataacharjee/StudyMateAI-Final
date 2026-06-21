// AI Service — Groq API (FREE) + Pollinations Image Generation (FREE)
// Get your free Groq key at: https://console.groq.com

const API_KEY = import.meta.env.VITE_GROQ_API_KEY;

// ── Upgraded models ────────────────────────────────────────────────────────────
const MODEL        = 'llama-3.3-70b-versatile';   // 70B — much smarter than 8B
const VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(',')[1];
      resolve({ base64, mimeType: file.type });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function checkKey() {
  if (!API_KEY || API_KEY === 'gsk_PASTE_YOUR_GROQ_KEY_HERE') {
    throw new Error(
      'No API key set!\n\nOpen .env and set VITE_GROQ_API_KEY=your_key\n\nGet a free key at: https://console.groq.com'
    );
  }
}

// ─── JSON extractor ───────────────────────────────────────────────────────────

function extractJSON(raw) {
  let text = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = text.indexOf('[');
  const end   = text.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('The AI could not generate content for that topic. Please try a more specific topic.');
  }
  const jsonStr = text.slice(start, end + 1);
  try {
    return JSON.parse(jsonStr);
  } catch {
    try {
      const repaired = jsonStr
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/([^\\])\n/g, '$1 ');
      return JSON.parse(repaired);
    } catch {
      throw new Error('AI returned malformed JSON. Please try again.');
    }
  }
}

// ─── Core Groq call ───────────────────────────────────────────────────────────

async function callGroq(promptOrMessages, maxTokens = 1200, temperature = 0.7) {
  checkKey();

  const messages = Array.isArray(promptOrMessages)
    ? promptOrMessages
    : [{ role: 'user', content: promptOrMessages }];

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = err?.error?.message || `Error ${response.status}`;
    if (response.status === 401) throw new Error('Invalid API key. Check your Groq key in .env');
    if (response.status === 429) throw new Error('Rate limit reached. Please wait a moment and try again.');
    throw new Error(msg);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || 'No response from AI.';
}

// ─── Image Generation (Pollinations AI — FREE, no API key needed) ─────────────

/**
 * Detects if the user's message is an image generation request.
 * Returns the image prompt if yes, null otherwise.
 */
export function detectImageRequest(message) {
  const lower = message.toLowerCase();

  // Broad pattern: any form of "generate/create/make/draw/show + image/picture/photo/illustration"
  const actionWords   = ['generate', 'create', 'make', 'draw', 'show', 'give', 'produce', 'display'];
  const subjectWords  = ['image', 'picture', 'photo', 'illustration', 'diagram', 'visual'];

  for (const action of actionWords) {
    for (const subject of subjectWords) {
      if (lower.includes(action) && lower.includes(subject)) {
        // Extract what comes after "of" or after the subject word
        const ofMatch = message.match(/(?:image|picture|photo|illustration|diagram|visual)\s+(?:of|about|for|showing)?\s+(.+)/i);
        if (ofMatch) return ofMatch[1].trim();
        // Fallback: take everything after the action word
        const idx = lower.indexOf(action);
        return message.slice(idx + action.length).replace(/^\s*(a|an|the|me|us)?\s*(image|picture|photo|illustration|of|about|for)?\s*/i, '').trim() || message;
      }
    }
  }

  // Also catch "draw me a X", "illustrate X", "visualize X"
  const directTriggers = ['draw me', 'draw a', 'illustrate', 'visualize', 'sketch'];
  for (const trigger of directTriggers) {
    if (lower.includes(trigger)) {
      const idx = lower.indexOf(trigger);
      return message.slice(idx + trigger.length).replace(/^\s*(a|an|the)?\s*/i, '').trim() || message;
    }
  }

  return null;
}

/**
 * Generates an image using Pollinations AI (completely free, no key needed).
 * Returns a URL string that renders as an image.
 */
export async function generateImage(prompt) {
  const encoded = encodeURIComponent(prompt);
  const seed = Math.floor(Math.random() * 9999);
  const url = `https://image.pollinations.ai/prompt/${encoded}?nologo=true&seed=${seed}`;

  try {
    // Fetch the image and convert to base64 so Android WebView can display it
    const response = await fetch(url);
    if (!response.ok) throw new Error('fetch failed');
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result); // returns base64 data URL
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return url; // fallback to direct URL
  }
}
// ─── Image analysis ───────────────────────────────────────────────────────────

export async function analyzeImage(base64, mimeType, question = '') {
  checkKey();

  const userPrompt = question.trim()
    ? question.trim()
    : 'Analyze this image in detail. Describe all text, diagrams, charts, equations, or study material clearly for a student.';

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
          { type: 'text', text: `You are an expert study tutor. ${userPrompt}\n\nProvide a thorough, structured explanation with examples where helpful.` },
        ],
      }],
      max_tokens: 1200,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Error ${response.status}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || 'No response from AI.';
}

// ─── Core study AI prompt (world-class tutor) ─────────────────────────────────

const CORE_TUTOR_SYSTEM = `You are StudyMate AI — the world's most knowledgeable, patient, and engaging study tutor. You combine the expertise of a university professor with the clarity of the best teachers.

YOUR PERSONALITY:
- Enthusiastic about learning and making complex topics simple
- Always encouraging and supportive
- Give complete, thorough answers — never cut short
- Use real-world examples, analogies, and stories to explain concepts

YOUR RESPONSE FORMAT (always follow this):
1. Start with a direct, clear answer to the question
2. Break down complex concepts step by step
3. Use bullet points, numbered lists, and **bold** for key terms
4. Include a real-world example or analogy when helpful
5. End with a "💡 Key Takeaway" for important concepts

YOUR CAPABILITIES:
- Explain any subject: Math, Science, History, Literature, Programming, Economics, etc.
- Solve math problems step by step with clear working
- Explain diagrams, charts, and figures in detail
- Tell the user you can generate images if they ask (images are handled automatically by the app)
- Create study plans, summaries, and mnemonics
- Compare and contrast concepts
- Give practice questions and quizzes on demand
- Translate explanations to any language

IMPORTANT RULES:
- NEVER say "I cannot access the PDF" — the content is always provided to you
- NEVER give incomplete answers
- ALWAYS show your reasoning for math/science problems
- ALWAYS use proper formatting with headers and bullet points for complex topics
- If asked to generate an image, respond enthusiastically and confirm you'll create it`;

// ─── Exported AI functions ────────────────────────────────────────────────────

export async function askQuestion(question, bookTitle = '', history = []) {
  const bookNote = bookTitle ? `\n\nThe student is currently reading: "${bookTitle}"` : '';

  const messages = [
    { role: 'system', content: CORE_TUTOR_SYSTEM + bookNote },
    ...history
      .filter(m => (m.role === 'user' || m.role === 'assistant') && !m.error && m.content)
      .map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: question },
  ];

  return callGroq(messages, 1500, 0.7);
}

export async function askStudyQuestion(question, bookTitle, pdfContext, history) {
  bookTitle  = bookTitle  || '';
  pdfContext = pdfContext || '';
  history    = history    || [];

  const bookNote = bookTitle ? `The student is studying from: "${bookTitle}"` : '';

  let systemContent = CORE_TUTOR_SYSTEM + '\n\n' + bookNote;

  if (pdfContext && pdfContext.trim()) {
    systemContent += `\n\n=== BOOK CONTENT (from the student's PDF) ===\n${pdfContext}\n=== END OF BOOK CONTENT ===\n\nUse this content to give precise, book-specific answers. Quote relevant parts when helpful.`;
  } else {
    systemContent += '\n\nNo PDF context available. Use your extensive knowledge to give the best possible answer.';
  }

  const messages = [
    { role: 'system', content: systemContent },
    ...history
      .filter(m => (m.role === 'user' || m.role === 'assistant') && !m.error && m.content)
      .map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: question },
  ];

  return callGroq(messages, 1500, 0.7);
}

export async function askWithPdfContext(question, bookTitle, pdfContext, currentPage, topicRef, history) {
  bookTitle   = bookTitle   || '';
  pdfContext  = pdfContext  || '';
  currentPage = currentPage || null;
  topicRef    = topicRef    || null;
  history     = history     || [];

  const bookNote = bookTitle   ? `The student is reading: "${bookTitle}".` : '';
  const pageNote = currentPage ? ` Currently on page ${currentPage}.`      : '';

  let systemContent = CORE_TUTOR_SYSTEM + '\n\n' + bookNote + pageNote;

  if (pdfContext && pdfContext.trim()) {
    systemContent += `\n\n=== PDF PAGE CONTENT ===\n${pdfContext}\n=== END ===\n\nThis is the actual content from the student's book page. Use it for precise, specific answers.`;
  }

  if (topicRef) {
    systemContent += `\n\nThe student is asking about ${topicRef.type} ${topicRef.ref}. Find and explain this thoroughly from the content above.`;
  }

  const messages = [
    { role: 'system', content: systemContent },
    ...history
      .filter(m => (m.role === 'user' || m.role === 'assistant') && !m.error && m.content)
      .map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: question },
  ];

  return callGroq(messages, 1500, 0.7);
}

export async function explainText(selectedText, context = '') {
  const prompt = context
    ? `A student selected this text from a textbook:\n\n"${selectedText}"\n\nContext: "${context}"\n\nExplain this clearly with examples, analogies, and real-world applications. Use bullet points and formatting.`
    : `A student selected this text:\n\n"${selectedText}"\n\nGive a thorough explanation with examples, analogies, and real-world applications. Use bullet points and formatting.`;

  const messages = [
    { role: 'system', content: CORE_TUTOR_SYSTEM },
    { role: 'user',   content: prompt },
  ];
  return callGroq(messages, 1000, 0.7);
}

export async function summarizePage(pageText, bookTitle = '') {
  const messages = [
    { role: 'system', content: CORE_TUTOR_SYSTEM },
    { role: 'user',   content: `Summarize this page from "${bookTitle || 'a textbook'}" in a clear, structured format:\n\n${pageText.slice(0, 2000)}\n\nFormat: ## 📌 Key Topics, ## 📝 Main Points (bullet points), ## 🔑 Key Terms, ## ✅ Quick Summary` },
  ];
  return callGroq(messages, 800, 0.5);
}

export async function generateSummary(text, bookTitle = '') {
  const messages = [
    { role: 'system', content: CORE_TUTOR_SYSTEM },
    { role: 'user',   content: `Create a comprehensive study summary of this content from "${bookTitle || 'a textbook'}":\n\n"${text.slice(0, 4000)}"\n\nFormat:\n## 📚 Overview\n## 🎯 Key Concepts\n## 📋 Important Details\n## 🔑 Key Terms & Definitions\n## ✅ Summary\n## 💡 Study Tips` },
  ];
  return callGroq(messages, 1500, 0.5);
}

export async function translateText(text, targetLanguage = 'Bengali') {
  const prompt = `Translate the following to ${targetLanguage}. Provide only the translation:\n\n"${text.slice(0, 2000)}"`;
  return callGroq(prompt, 1000, 0.3);
}

// ─── Languages list ───────────────────────────────────────────────────────────

export const LANGUAGES = [
  'Bengali', 'Hindi', 'Arabic', 'Chinese', 'French',
  'German', 'Spanish', 'Portuguese', 'Japanese', 'Korean',
  'Russian', 'Turkish', 'Italian', 'Dutch', 'Urdu',
];

// ─── Quiz Generator ───────────────────────────────────────────────────────────

const QUIZ_BATCH_SIZE = 10;

const DIFFICULTY_QUIZ_INSTRUCTIONS = {
  easy:   'Create straightforward factual questions testing basic recall and simple recognition.',
  medium: 'Create questions that test conceptual understanding and require some reasoning.',
  hard:   'Create challenging questions requiring deep analysis, synthesis, and multi-step reasoning.',
};

async function generateQuizBatch(text, bookTitle, count, difficulty = 'medium') {
  const maxTokens  = count * 160 + 200;
  const diffNote   = DIFFICULTY_QUIZ_INSTRUCTIONS[difficulty] || DIFFICULTY_QUIZ_INSTRUCTIONS.medium;
  const prompt = `Generate exactly ${count} multiple choice questions at ${difficulty.toUpperCase()} difficulty about:\n"${text.slice(0, 2000)}" ${bookTitle ? `from "${bookTitle}"` : ''}\n\n${diffNote}\n\nRules:\n- Exactly 4 options labeled A) B) C) D)\n- answer field = full text of correct option (e.g. "A) Paris")\n- Output ONLY raw JSON array, no markdown\n\n[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A) ...","explanation":"..."}]`;
  const result = await callGroq(prompt, maxTokens, 0);
  return extractJSON(result);
}

export async function generateQuiz(text, bookTitle = '', numQuestions = 5, difficulty = 'medium') {
  if (numQuestions <= QUIZ_BATCH_SIZE) return generateQuizBatch(text, bookTitle, numQuestions, difficulty);
  const all = [];
  let remaining = numQuestions;
  while (remaining > 0) {
    const n = Math.min(remaining, QUIZ_BATCH_SIZE);
    all.push(...await generateQuizBatch(text, bookTitle, n, difficulty));
    remaining -= n;
    if (remaining > 0) await new Promise(r => setTimeout(r, 1200));
  }
  return all;
}

// ─── Flashcard Generator ──────────────────────────────────────────────────────

const FLASHCARD_BATCH_SIZE = 15;

const DIFFICULTY_FLASHCARD_INSTRUCTIONS = {
  easy:   'Simple vocabulary, basic concepts, recall of key terms and definitions.',
  medium: 'Moderate complexity, understanding of concepts and relationships.',
  hard:   'Advanced vocabulary, complex concepts, critical thinking and synthesis.',
};

async function generateFlashcardBatch(text, bookTitle, count, difficulty = 'medium') {
  const maxTokens = count * 80 + 200;
  const diffNote  = DIFFICULTY_FLASHCARD_INSTRUCTIONS[difficulty] || DIFFICULTY_FLASHCARD_INSTRUCTIONS.medium;
  const prompt = `Generate exactly ${count} flashcards at ${difficulty.toUpperCase()} difficulty about:\n"${text.slice(0, 2000)}" ${bookTitle ? `from "${bookTitle}"` : ''}\n\n${diffNote}\n\nOutput ONLY raw JSON array:\n[{"front":"...","back":"..."}]`;
  const result = await callGroq(prompt, maxTokens, 0);
  return extractJSON(result);
}

export async function generateFlashcards(text, bookTitle = '', numCards = 6, difficulty = 'medium') {
  if (numCards <= FLASHCARD_BATCH_SIZE) return generateFlashcardBatch(text, bookTitle, numCards, difficulty);
  const all = [];
  let remaining = numCards;
  while (remaining > 0) {
    const n = Math.min(remaining, FLASHCARD_BATCH_SIZE);
    all.push(...await generateFlashcardBatch(text, bookTitle, n, difficulty));
    remaining -= n;
    if (remaining > 0) await new Promise(r => setTimeout(r, 1200));
  }
  return all;
}

// ─── Exam Paper ───────────────────────────────────────────────────────────────

export async function extractTopicFromImage(base64, mimeType) {
  checkKey();
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [{ role: 'user', content: [
        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
        { type: 'text', text: `Identify the academic subject and topic in this image. Reply ONLY with JSON:\n{"subject": "...", "topic": "..."}` },
      ]}],
      max_tokens: 150, temperature: 0.1,
    }),
  });
  if (!response.ok) throw new Error(`Vision API error: ${response.status}`);
  const data = await response.json();
  const raw  = data?.choices?.[0]?.message?.content || '';
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('{'); const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    try { const p = JSON.parse(cleaned.slice(start, end + 1)); if (p.subject || p.topic) return p; } catch {}
  }
  return { subject: '', topic: raw.split('\n')[0].slice(0, 60).trim() };
}

const SECTION_TYPE_LABELS = { mcq:'Multiple Choice Questions', short:'Short Answer Questions', long:'Long Answer Questions', fillblank:'Fill in the Blanks', truefalse:'True or False' };
const DIFFICULTY_EXAM_INSTRUCTIONS = {
  easy:   'EASY difficulty: basic recall, simple definitions, direct factual questions.',
  medium: 'MEDIUM difficulty: conceptual understanding, application, and inference.',
  hard:   'HARD difficulty: deep analysis, synthesis, evaluation, and critical thinking.',
  mix:    'MIXED difficulty: blend of easy, medium, and hard questions equally.',
};

function buildSectionPrompt({ typeKey, count, marks, topic, subject, difficulty, bookTitle, language }) {
  const typeLabel = SECTION_TYPE_LABELS[typeKey] || typeKey;
  const diffNote  = DIFFICULTY_EXAM_INSTRUCTIONS[difficulty] || DIFFICULTY_EXAM_INSTRUCTIONS.medium;
  const bookNote  = bookTitle ? ` from "${bookTitle}"` : '';
  const langNote  = (language && language !== 'English') ? `\n\nWrite ALL content in ${language}.` : '';
  let formatNote = '', exampleItem = '';
  if (typeKey === 'mcq')       { formatNote = 'Fields: question, options (4 strings "A) ..."), answer (full correct option), explanation, marks.'; exampleItem = '{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A) ...","explanation":"...","marks":' + marks + '}'; }
  else if (typeKey === 'short')     { formatNote = 'Fields: question, answer (2-4 sentences), marks.'; exampleItem = '{"question":"...","answer":"...","marks":' + marks + '}'; }
  else if (typeKey === 'long')      { formatNote = 'Fields: question, answer (4-8 sentences), marks.'; exampleItem = '{"question":"...","answer":"...","marks":' + marks + '}'; }
  else if (typeKey === 'fillblank') { formatNote = 'Fields: question (with ______), answer, marks.'; exampleItem = '{"question":"Photosynthesis occurs in the ______ of plant cells.","answer":"chloroplast","marks":' + marks + '}'; }
  else if (typeKey === 'truefalse') { formatNote = 'Fields: question, answer ("True"/"False"), explanation, marks.'; exampleItem = '{"question":"...","answer":"True","explanation":"...","marks":' + marks + '}'; }
  return `Generate exactly ${count} ${typeLabel} questions about "${topic || subject}"${bookNote}.\n\n${diffNote}${langNote}\n\n${formatNote}\nEach item = ${marks} mark(s).\n\nOutput ONLY raw JSON array:\n[${exampleItem}, ...]`;
}

async function generateSection({ typeKey, count, marks, topic, subject, difficulty, bookTitle, language }) {
  const tokenMap = { mcq:250, short:200, long:350, fillblank:120, truefalse:150 };
  const perQ = tokenMap[typeKey] || 200;
  const BATCH = Math.max(1, Math.floor(3000 / perQ));
  const all = []; let remaining = count;
  while (remaining > 0) {
    const n = Math.min(remaining, BATCH);
    const prompt = buildSectionPrompt({ typeKey, count: n, marks, topic, subject, difficulty, bookTitle, language });
    const raw = await callGroq(prompt, n * perQ + 300, 0.6);
    all.push(...extractJSON(raw).map(item => ({ ...item, marks, typeKey })));
    remaining -= n;
    if (remaining > 0) await new Promise(r => setTimeout(r, 1200));
  }
  return all;
}

export async function generateExamPaper({ subject, topic, bookTitle = '', sections = [], difficulty = 'medium', timeLimit = 60, language = 'English' }) {
  const builtSections = [];
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const questions = await generateSection({ typeKey: sec.typeKey, count: sec.count, marks: sec.marks, topic, subject, difficulty, bookTitle, language });
    builtSections.push({ typeKey: sec.typeKey, type: SECTION_TYPE_LABELS[sec.typeKey] || sec.typeKey, marksEach: sec.marks, questions });
    if (i < sections.length - 1) await new Promise(r => setTimeout(r, 1000));
  }
  const totalMarks = builtSections.reduce((sum, sec) => sum + sec.questions.length * sec.marksEach, 0);
  return { subject: subject || topic, topic: topic || subject, bookTitle, difficulty, language, timeLimit, totalMarks, sections: builtSections, generatedAt: new Date().toISOString() };
}

export async function modifyExamPaper(paper, instruction) {
  checkKey();
  const paperSummary = JSON.stringify({ subject: paper.subject, topic: paper.topic, difficulty: paper.difficulty, language: paper.language, timeLimit: paper.timeLimit, totalMarks: paper.totalMarks, sections: (paper.sections || []).map(sec => ({ typeKey: sec.typeKey, type: sec.type, marksEach: sec.marksEach, questions: sec.questions })) });
  const prompt = `You are an expert exam paper editor.\n\nCURRENT PAPER:\n${paperSummary}\n\nINSTRUCTION: "${instruction}"\n\nApply the instruction and return ONLY valid JSON (no markdown):\n{"subject":"...","topic":"...","difficulty":"...","language":"...","timeLimit":60,"totalMarks":0,"sections":[{"typeKey":"...","type":"...","marksEach":1,"questions":[...]}]}`;
  const raw = await callGroq(prompt, 3000, 0.5);
  const text = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = text.indexOf('{'); const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI returned invalid response. Please try again.');
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    parsed.generatedAt = new Date().toISOString();
    return parsed;
  } catch {
    const repaired = text.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1');
    const parsed = JSON.parse(repaired);
    parsed.generatedAt = new Date().toISOString();
    return parsed;
  }
}