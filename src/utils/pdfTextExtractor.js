// PDF Text Extractor — uses the pdfjs instance already loaded by react-pdf
// react-pdf sets pdfjs.GlobalWorkerOptions and registers the worker globally,
// so we reuse it here instead of importing a second copy.

import { pdfjs } from 'react-pdf';

/**
 * Get an open pdfjs document from a URL.
 * Reuses the worker already set up by react-pdf.
 */
async function openPdf(pdfUrl) {
  const loadingTask = pdfjs.getDocument({
    url: pdfUrl,
    // Disable range requests to avoid CORS issues with blob URLs
    disableRange: false,
    disableStream: false,
  });
  return loadingTask.promise;
}

/**
 * Extract text from a range of pages around the current page.
 * Returns a plain string, capped at charLimit characters.
 */
export async function extractPdfContextAroundPage(pdfUrl, currentPage, numPages, charLimit = 3500) {
  if (!pdfUrl) return '';
  try {
    const pdf   = await openPdf(pdfUrl);
    const total = numPages || pdf.numPages;

    // Extract current page + 1 page before + 2 pages after for context
    const start = Math.max(1, currentPage - 1);
    const end   = Math.min(total, currentPage + 2);

    let text = '';
    for (let p = start; p <= end; p++) {
      if (text.length >= charLimit) break;
      const page    = await pdf.getPage(p);
      const content = await page.getTextContent();
      // Join items; insert space between words but preserve line breaks roughly
      const pageText = content.items
        .map(item => item.str + (item.hasEOL ? '\n' : ' '))
        .join('');
      text += `\n[Page ${p}]\n${pageText.trim()}`;
    }
    return text.slice(0, charLimit);
  } catch (e) {
    console.warn('PDF text extraction failed:', e.message);
    return '';
  }
}

/**
 * Parse a topic reference like "3.1", "section 3.1", "chapter 3", "figure 2.3"
 * Returns { type, ref } or null.
 */
export function parseTopicRef(question) {
  const secPattern  = /(?:section|topic|sub[- ]?section|point|part)\s*(\d+(?:\.\d+)*)/i;
  const figPattern  = /(?:figure|fig|diagram|image|chart|table|illustration)\s*(\d+(?:\.\d+)*)/i;
  const chapPattern = /chapter\s*(\d+)/i;
  const bareNumPat  = /\b(\d+\.\d+(?:\.\d+)?)\b/;

  const figMatch  = question.match(figPattern);
  const secMatch  = question.match(secPattern);
  const chapMatch = question.match(chapPattern);
  const bareMatch = question.match(bareNumPat);

  if (figMatch)  return { type: 'figure',  ref: figMatch[1] };
  if (secMatch)  return { type: 'section', ref: secMatch[1] };
  if (chapMatch) return { type: 'chapter', ref: chapMatch[1] };
  if (bareMatch) return { type: 'section', ref: bareMatch[1] };
  return null;
}