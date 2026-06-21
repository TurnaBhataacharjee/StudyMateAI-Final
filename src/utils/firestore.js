// Firestore service — Auth, highlights, bookmarks, progress
// PDFs stored locally via IndexedDB (see pdfStorage.js)
/*
import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

// ─── Books (metadata in Firestore, file in IndexedDB) ────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(30);
  await savePDF(bookId, file);
  onProgress && onProgress(70);

  const url = await getPDF(bookId);
  onProgress && onProgress(90);

  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url, uploadedAt: new Date().toISOString() };
}

/*export async function getBooks(userId) {
  const snap = await getDocs(
    query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
  );
  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    const url = await getPDF(data.id);
    books.push({
      ...data,
      url,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}*/
/*export async function getBooks(userId) {
  const snap = await getDocs(
    query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
  );
  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    let url = null;
    try {
      url = await getPDF(data.id);
    } catch (e) {
      console.warn('PDF not found for:', data.id);
    }
    books.push({
      ...data,
      url: url || null,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  await deletePDF(bookId);
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  const snap = await getDocs(
    query(
      collection(db, 'users', userId, 'highlights'),
      where('bookId', '==', bookId),
      orderBy('page', 'asc')
    )
  );
  return snap.docs.map(d => d.data());
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
  ]);
  return { books, readingProgress: progress };
}*/


/*second coment
import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(30);
  await savePDF(bookId, file);
  onProgress && onProgress(70);

  // Get fresh blob URL
  const url = await getPDF(bookId);
  onProgress && onProgress(90);

  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    // If index not ready, fetch without ordering
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    // Always reload fresh blob URL from IndexedDB
    let url = null;
    try {
      url = await getPDF(data.id);
    } catch (e) {
      console.warn('PDF not found in IndexedDB for book:', data.id);
    }
    books.push({
      ...data,
      url: url || null,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('Storage delete failed:', e); }
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    // Fallback without ordering if index not ready
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId)
      )
    );
    return snap.docs.map(d => d.data());
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
  ]);
  return { books, readingProgress: progress };
}*/



/*import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(30);
  await savePDF(bookId, file);
  onProgress && onProgress(70);

  const url = await getPDF(bookId);
  onProgress && onProgress(90);

  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    // Firestore index may not be ready yet — fall back to unordered
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    let url = null;
    try {
      url = await getPDF(data.id);
    } catch (e) {
      console.warn('PDF not found in IndexedDB for book:', data.id);
    }
    books.push({
      ...data,
      url: url || null,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('IndexedDB delete failed:', e); }
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    // Fallback without ordering if composite index not ready
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), where('bookId', '==', bookId))
    );
    return snap.docs.map(d => d.data());
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
  ]);
  return { books, readingProgress: progress };
}*/


/*import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(30);
  await savePDF(bookId, file);
  onProgress && onProgress(70);

  const url = await getPDF(bookId);
  onProgress && onProgress(90);

  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    let url = null;
    try {
      url = await getPDF(data.id);
    } catch (e) {
      console.warn('PDF not found in IndexedDB for book:', data.id);
    }
    books.push({
      ...data,
      url: url || null,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('IndexedDB delete failed:', e); }
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), where('bookId', '==', bookId))
    );
    return snap.docs.map(d => d.data());
  }
}

// Fetch ALL highlights across every book — used by Notes page on login
export async function getAllHighlights(userId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        orderBy('page', 'asc')
      )
    );
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  } catch (e) {
    // Fallback without ordering if index not ready
    console.warn('getAllHighlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(collection(db, 'users', userId, 'highlights'));
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress, highlights] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
    getAllHighlights(userId),
  ]);
  return { books, readingProgress: progress, highlights };
}*/


// Firestore service — Auth, highlights, bookmarks, progress
// PDFs stored locally via IndexedDB (see pdfStorage.js)

/*second comment
import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

// ─── Books (metadata in Firestore, file in IndexedDB) ────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(30);
  // Save PDF file to IndexedDB
  await savePDF(bookId, file);
  onProgress && onProgress(70);

  // Get object URL for immediate use
  const url = await getPDF(bookId);
  onProgress && onProgress(90);

  // Save metadata to Firestore
  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  const snap = await getDocs(
    query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
  );
  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    const url = await getPDF(data.id);
    books.push({
      ...data,
      url,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  await deletePDF(bookId);
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  const snap = await getDocs(
    query(
      collection(db, 'users', userId, 'highlights'),
      where('bookId', '==', bookId),
      orderBy('page', 'asc')
    )
  );
  return snap.docs.map(d => d.data());
}

// Load ALL highlights across every book for the Notes page
export async function getAllHighlights(userId) {
  const snap = await getDocs(
    query(
      collection(db, 'users', userId, 'highlights'),
      orderBy('page', 'asc')
    )
  );
  // Group by bookId → { [bookId]: [highlight, ...] }
  const result = {};
  snap.docs.forEach(d => {
    const h = d.data();
    if (!result[h.bookId]) result[h.bookId] = [];
    result[h.bookId].push(h);
  });
  return result;
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress, highlights] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
    getAllHighlights(userId),
  ]);
  return { books, readingProgress: progress, highlights };
}*/






/*import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

const CLOUDINARY_CLOUD  = 'danhcfky0';
const CLOUDINARY_PRESET = 'studymate_pdfs';

// ─── Cloudinary Upload ────────────────────────────────────────────────────────

async function uploadToCloudinary(file, bookId, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_PRESET);
    formData.append('public_id', `studymate/${bookId}`);
    formData.append('resource_type', 'raw');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/raw/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 55) + 30;
        onProgress && onProgress(Math.min(pct, 88));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText).secure_url);
      } else {
        reject(new Error('Cloudinary upload failed: ' + xhr.responseText));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(10);

  // 1. Save to IndexedDB for instant local access
  await savePDF(bookId, file);
  onProgress && onProgress(25);

  // 2. Upload to Cloudinary for cross-device access
  let cloudinaryUrl = null;
  try {
    cloudinaryUrl = await uploadToCloudinary(file, bookId, onProgress);
  } catch (e) {
    console.warn('Cloudinary upload failed, using local only:', e.message);
  }

  onProgress && onProgress(92);

  // 3. Get local blob URL for immediate use
  const localUrl = await getPDF(bookId);
  onProgress && onProgress(97);

  // 4. Save metadata to Firestore
  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    cloudinaryUrl: cloudinaryUrl || null,
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  return { ...book, url: localUrl || cloudinaryUrl, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();

    // Try IndexedDB first (fast + offline), fall back to Cloudinary (cross-device)
    let url = null;
    try {
      url = await getPDF(data.id);
    } catch (e) {
      // not in local storage
    }
    if (!url) url = data.cloudinaryUrl || null;

    books.push({
      ...data,
      url,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('IndexedDB delete failed:', e); }
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), where('bookId', '==', bookId))
    );
    return snap.docs.map(d => d.data());
  }
}

// Load ALL highlights across every book for the Notes page
export async function getAllHighlights(userId) {
  try {
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), orderBy('page', 'asc'))
    );
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  } catch (e) {
    console.warn('getAllHighlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(collection(db, 'users', userId, 'highlights'));
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress, highlights] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
    getAllHighlights(userId),
  ]);
  return { books, readingProgress: progress, highlights };
}*/



/*comment out

import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

const CLOUDINARY_CLOUD  = 'danhcfky0';
const CLOUDINARY_PRESET = 'studymate_pdfs';

// ─── Cloudinary Upload ────────────────────────────────────────────────────────

async function uploadToCloudinary(file, bookId, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_PRESET);
    formData.append('public_id', `studymate/${bookId}`);
    formData.append('resource_type', 'raw');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/raw/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 55) + 30;
        onProgress && onProgress(Math.min(pct, 88));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        const data = JSON.parse(xhr.responseText);
        console.log('✅ Cloudinary upload success:', data.secure_url);
        resolve(data.secure_url);
      } else {
        console.error('❌ Cloudinary upload failed:', xhr.responseText);
        reject(new Error('Cloudinary upload failed: ' + xhr.responseText));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(10);

  // 1. Save to IndexedDB for instant local access
  await savePDF(bookId, file);
  onProgress && onProgress(25);

  // 2. Upload to Cloudinary for cross-device access
  let cloudinaryUrl = null;
  try {
    cloudinaryUrl = await uploadToCloudinary(file, bookId, onProgress);
  } catch (e) {
    console.warn('⚠️ Cloudinary upload failed, using local only:', e.message);
  }

  onProgress && onProgress(92);

  // 3. Get local blob URL for immediate use
  const localUrl = await getPDF(bookId);
  onProgress && onProgress(97);

  // 4. Save metadata to Firestore (with cloudinaryUrl)
  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    cloudinaryUrl: cloudinaryUrl || null,
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  console.log('📚 Book saved. cloudinaryUrl:', cloudinaryUrl);
  return { ...book, url: localUrl || cloudinaryUrl, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    let url = null;
    try { url = await getPDF(data.id); } catch (e) {}
    if (!url) url = data.cloudinaryUrl || null;
    books.push({
      ...data,
      url,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('IndexedDB delete failed:', e); }
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), where('bookId', '==', bookId))
    );
    return snap.docs.map(d => d.data());
  }
}

export async function getAllHighlights(userId) {
  try {
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), orderBy('page', 'asc'))
    );
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  } catch (e) {
    const snap = await getDocs(collection(db, 'users', userId, 'highlights'));
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress, highlights] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
    getAllHighlights(userId),
  ]);
  return { books, readingProgress: progress, highlights };
}
*/


import {
  collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, updateDoc, query, where, orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { savePDF, deletePDF, getPDF } from './pdfStorage';

const SUPABASE_URL    = 'https://vpeyimxjsranuxjxsgmm.supabase.co';
const SUPABASE_ANON   = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZwZXlpbXhqc3JhbnV4anhzZ21tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwODg1MjksImV4cCI6MjA4OTY2NDUyOX0.q8DO8YrVvrG6XGSTwRsE6js6Q5h9GyOqB2L5tm8S620';
const BUCKET          = 'pdfs';

// ─── Supabase Storage ─────────────────────────────────────────────────────────

async function uploadToSupabase(file, bookId, onProgress) {
  const path = `${bookId}.pdf`;
  const url  = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${SUPABASE_ANON}`);
    xhr.setRequestHeader('x-upsert', 'true');
    xhr.setRequestHeader('Content-Type', 'application/pdf');

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 55) + 30;
        onProgress && onProgress(Math.min(pct, 88));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 201) {
        // Build public URL
        const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
        console.log('✅ Supabase upload success:', publicUrl);
        resolve(publicUrl);
      } else {
        console.error('❌ Supabase upload failed:', xhr.status, xhr.responseText);
        reject(new Error(`Supabase upload failed: ${xhr.status} ${xhr.responseText}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(file);
  });
}

async function deleteFromSupabase(bookId) {
  const path = `${bookId}.pdf`;
  const url  = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`;
  try {
    await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${SUPABASE_ANON}` },
    });
  } catch (e) {
    console.warn('Supabase delete failed:', e);
  }
}

// ─── Books ────────────────────────────────────────────────────────────────────

export async function uploadBook(userId, file, onProgress) {
  const bookId = `${Date.now()}_${Math.random().toString(36).slice(2)}`;

  onProgress && onProgress(10);
  await savePDF(bookId, file);
  onProgress && onProgress(25);

  let supabaseUrl = null;
  try {
    supabaseUrl = await uploadToSupabase(file, bookId, onProgress);
  } catch (e) {
    console.warn('⚠️ Supabase upload failed, using local only:', e.message);
  }

  onProgress && onProgress(92);
  const localUrl = await getPDF(bookId);
  onProgress && onProgress(97);

  const book = {
    id: bookId,
    title: file.name.replace(/\.pdf$/i, ''),
    size: file.size,
    uploadedAt: serverTimestamp(),
    supabaseUrl: supabaseUrl || null,
    userId,
  };
  await setDoc(doc(db, 'users', userId, 'books', bookId), book);
  onProgress && onProgress(100);

  console.log('📚 Book saved. supabaseUrl:', supabaseUrl);
  return { ...book, url: localUrl || supabaseUrl, uploadedAt: new Date().toISOString() };
}

export async function getBooks(userId) {
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', userId, 'books'), orderBy('uploadedAt', 'desc'))
    );
  } catch (e) {
    console.warn('Ordered query failed, falling back:', e.message);
    snap = await getDocs(collection(db, 'users', userId, 'books'));
  }

  const books = [];
  for (const d of snap.docs) {
    const data = d.data();
    let url = null;
    try { url = await getPDF(data.id); } catch (e) {}
    // Fall back to Supabase URL if not in local IndexedDB
    if (!url) url = data.supabaseUrl || null;
    books.push({
      ...data,
      url,
      uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
    });
  }
  return books;
}

export async function deleteBook(userId, bookId) {
  try { await deletePDF(bookId); } catch (e) { console.warn('IndexedDB delete failed:', e); }
  await deleteFromSupabase(bookId);
  await deleteDoc(doc(db, 'users', userId, 'books', bookId));
}

// ─── Reading Progress ─────────────────────────────────────────────────────────

export async function saveProgress(userId, bookId, page) {
  await setDoc(
    doc(db, 'users', userId, 'progress', bookId),
    { bookId, page, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function getAllProgress(userId) {
  const snap = await getDocs(collection(db, 'users', userId, 'progress'));
  const result = {};
  snap.docs.forEach(d => { result[d.data().bookId] = d.data().page; });
  return result;
}

// ─── Highlights ───────────────────────────────────────────────────────────────

export async function saveHighlight(userId, bookId, highlight) {
  await setDoc(
    doc(db, 'users', userId, 'highlights', highlight.id),
    { ...highlight, bookId, createdAt: serverTimestamp() }
  );
}

export async function updateHighlightNote(userId, highlightId, note) {
  await updateDoc(doc(db, 'users', userId, 'highlights', highlightId), { note });
}

export async function deleteHighlight(userId, highlightId) {
  await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
}

export async function getHighlights(userId, bookId) {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', userId, 'highlights'),
        where('bookId', '==', bookId),
        orderBy('page', 'asc')
      )
    );
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.warn('Highlights ordered query failed, falling back:', e.message);
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), where('bookId', '==', bookId))
    );
    return snap.docs.map(d => d.data());
  }
}

export async function getAllHighlights(userId) {
  try {
    const snap = await getDocs(
      query(collection(db, 'users', userId, 'highlights'), orderBy('page', 'asc'))
    );
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  } catch (e) {
    const snap = await getDocs(collection(db, 'users', userId, 'highlights'));
    const result = {};
    snap.docs.forEach(d => {
      const h = d.data();
      if (!result[h.bookId]) result[h.bookId] = [];
      result[h.bookId].push(h);
    });
    return result;
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export async function saveBookmarks(userId, bookId, pages) {
  await setDoc(
    doc(db, 'users', userId, 'bookmarks', bookId),
    { bookId, pages, updatedAt: serverTimestamp() }
  );
}

export async function getBookmarks(userId, bookId) {
  const snap = await getDoc(doc(db, 'users', userId, 'bookmarks', bookId));
  return snap.exists() ? (snap.data().pages || []) : [];
}

// ─── Load all user data ───────────────────────────────────────────────────────

export async function loadUserData(userId) {
  const [books, progress, highlights] = await Promise.all([
    getBooks(userId),
    getAllProgress(userId),
    getAllHighlights(userId),
  ]);
  return { books, readingProgress: progress, highlights };
}


