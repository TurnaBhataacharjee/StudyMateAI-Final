// PDF Storage using IndexedDB

const DB_NAME = 'studymate_pdfs';
const DB_VERSION = 1;
const STORE_NAME = 'books';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        console.log('IndexedDB store created');
      }
    };

    req.onsuccess = (e) => {
      resolve(e.target.result);
    };

    req.onerror = (e) => {
      console.error('IndexedDB open error:', e.target.error);
      reject(e.target.error);
    };

    req.onblocked = () => {
      console.warn('IndexedDB blocked — close other tabs');
    };
  });
}

export async function savePDF(bookId, file) {
  console.log('savePDF called for:', bookId, 'size:', file.size);
  try {
    const db = await openDB();
    const arrayBuffer = await file.arrayBuffer();
    console.log('ArrayBuffer size:', arrayBuffer.byteLength);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put({ id: bookId, data: arrayBuffer, type: file.type || 'application/pdf' });

      putReq.onsuccess = () => {
        console.log('PDF saved to IndexedDB successfully:', bookId);
        resolve();
      };

      putReq.onerror = (e) => {
        console.error('PDF save error:', e.target.error);
        reject(e.target.error);
      };

      tx.onerror = (e) => {
        console.error('Transaction error:', e.target.error);
        reject(e.target.error);
      };
    });
  } catch (e) {
    console.error('savePDF failed:', e);
    throw e;
  }
}

export async function getPDF(bookId) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(bookId);

      req.onsuccess = () => {
        if (req.result && req.result.data) {
          const blob = new Blob([req.result.data], {
            type: req.result.type || 'application/pdf',
          });
          const url = URL.createObjectURL(blob);
          console.log('PDF URL created for:', bookId);
          resolve(url);
        } else {
          console.warn('No PDF found in IndexedDB for:', bookId);
          resolve(null);
        }
      };

      req.onerror = (e) => {
        console.error('getPDF error:', e.target.error);
        reject(e.target.error);
      };
    });
  } catch (e) {
    console.error('getPDF failed:', e);
    return null;
  }
}

export async function deletePDF(bookId) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(bookId);
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  } catch (e) {
    console.error('deletePDF failed:', e);
  }
}

export async function listPDFs() {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  } catch (e) {
    return [];
  }
}