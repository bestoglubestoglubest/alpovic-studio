(() => {
  'use strict';
  window.RP = window.RP || {};

  const PDFJS_SCRIPT = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  let pdfjsPromise = null;

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfjsPromise) {
      pdfjsPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = PDFJS_SCRIPT;
        s.onload = () => {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
            resolve(window.pdfjsLib);
          } else {
            reject(new Error('PDFJS_MISSING'));
          }
        };
        s.onerror = () => reject(new Error('PDFJS_LOAD_FAILED'));
        document.head.appendChild(s);
      });
    }
    return pdfjsPromise;
  }

  async function extractTextFromFile(file) {
    if (!file) throw new Error('NO_FILE');
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
      return await file.text();
    }

    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      const pdfjs = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const pages = [];

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        let lastY = null;
        let pageStr = '';

        for (const item of content.items) {
          if (!('str' in item)) continue;
          const y = item.transform?.[5];
          if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 6) {
            pageStr += '\n';
          } else if (pageStr && !pageStr.endsWith(' ') && !pageStr.endsWith('\n')) {
            pageStr += ' ';
          }
          pageStr += item.str;
          if (y !== undefined) lastY = y;
        }
        pages.push(pageStr.trim());
      }

      const fullText = pages.join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
      if (!fullText) throw new Error('EMPTY_PDF');
      return fullText;
    }

    throw new Error('UNSUPPORTED_FILE');
  }

  window.RP.extractTextFromFile = extractTextFromFile;
})();
