import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { ExtractedDocument, ExtractedPdfPage } from '../src/types/edu.ts';

// Configure worker path cleanly for Node.js ESM execution
const workerPath = path.resolve(
  process.cwd(),
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'
);
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;

export async function extractPdfFromBuffer(
  buffer: Buffer,
  fileName: string
): Promise<ExtractedDocument> {
  if (!buffer || buffer.length === 0) {
    throw new Error('The uploaded PDF file is empty.');
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });

  let pdfDocument;
  try {
    pdfDocument = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('password')) {
      throw new Error(
        'This PDF is password-protected. Please upload an unlocked PDF document.'
      );
    }
    throw new Error(
      'Unable to read this PDF file. Please verify it is a valid, uncorrupted PDF.'
    );
  }

  const pageCount = pdfDocument.numPages;
  if (pageCount === 0) {
    throw new Error('The uploaded PDF contains zero pages.');
  }

  const pages: ExtractedPdfPage[] = [];
  let totalCharacters = 0;

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();

    const parts: string[] = [];
    let lastY: number | null = null;

    for (const item of textContent.items) {
      if ('str' in item) {
        const currentY =
          Array.isArray(item.transform) && item.transform.length >= 6
            ? item.transform[5]
            : null;
        if (lastY !== null && currentY !== null && Math.abs(lastY - currentY) > 4) {
          parts.push('\n');
        } else if (parts.length > 0 && !parts[parts.length - 1].endsWith('\n')) {
          parts.push(' ');
        }
        parts.push(item.str);
        if (currentY !== null) {
          lastY = currentY;
        }
      }
    }

    const cleaned = parts
      .join('')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    totalCharacters += cleaned.length;
    pages.push({
      pageNumber,
      text: cleaned,
    });
  }

  await pdfDocument.cleanup();
  await loadingTask.destroy();

  if (totalCharacters < 10) {
    throw new Error(
      'No readable text could be extracted from this PDF. It may contain only scanned images without selectable text.'
    );
  }

  return {
    fileName,
    pageCount,
    totalCharacters,
    pages,
    extractedAt: new Date().toISOString(),
  };
}
