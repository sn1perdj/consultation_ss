// IDs are processed entirely in the browser, before the upload leaves the device.
const limit = 1024 * 1024 - 1024;
function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Unable to prepare this image.')), 'image/jpeg', quality));
}
async function jpeg(canvas: HTMLCanvasElement, budget: number): Promise<Blob> {
  for (const quality of [0.92, 0.85, 0.76, 0.66, 0.56]) {
    const blob = await canvasBlob(canvas, quality);
    if (blob.size <= budget) return blob;
  }
  throw new Error('This ID cannot fit below 1 MB at readable quality. Please upload a closer crop or fewer pages.');
}
export async function compressIdentityFile(file: File): Promise<File> {
  if (!/\.(jpe?g|png|pdf)$/i.test(file.name) || !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) throw new Error('Choose a JPG, JPEG, PNG or PDF file.');
  if (!file.size) throw new Error('This file is empty.');
  if (file.size > 100 * 1024 * 1024) throw new Error('For reliable processing on your device, please upload an ID below 100 MB.');
  if (file.size <= limit) return file;
  if (file.type !== 'application/pdf') {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    try {
      for (const longEdge of [2400, 2000, 1600]) {
        const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d'); if (!context) throw new Error('Image processing is unavailable in this browser.');
        context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        try { const blob = await jpeg(canvas, limit); return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }); }
        catch { if (longEdge === 1600) throw new Error('Unable to compress this image clearly below 1 MB. Please crop it to the ID.'); }
        finally { canvas.width = 0; canvas.height = 0; }
      }
    } finally { bitmap.close(); }
  }
  const [{ getDocument, GlobalWorkerOptions }, { PDFDocument }] = await Promise.all([import('pdfjs-dist'), import('pdf-lib')]);
  GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true, wasmUrl: '/vendor/pdfjs/wasm/', standardFontDataUrl: '/vendor/pdfjs/standard_fonts/', cMapUrl: '/vendor/pdfjs/cmaps/', cMapPacked: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 8) throw new Error('Please upload only the ID pages, up to 8 pages, so the compressed copy stays readable.');
    for (const edge of [2200, 1800, 1600]) {
      const output = await PDFDocument.create();
      let failed = false;
      for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number), original = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(3, edge / Math.max(original.width, original.height)) });
        const canvas = document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext('2d'); if (!context) throw new Error('PDF processing is unavailable in this browser.');
        try {
          await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
          const blob = await jpeg(canvas, Math.floor((limit - 20000) / pdf.numPages));
          const image = await output.embedJpg(await blob.arrayBuffer());
          output.addPage([original.width, original.height]).drawImage(image, { x: 0, y: 0, width: original.width, height: original.height });
        } catch { failed = true; break; }
        finally { canvas.width = 0; canvas.height = 0; page.cleanup(); }
      }
      if (!failed) { const bytes = await output.save({ useObjectStreams: true }); if (bytes.length <= limit) return new File([new Uint8Array(bytes)], file.name, { type: 'application/pdf' }); }
    }
    throw new Error('This PDF cannot fit below 1 MB at readable quality. Please upload a clear image or fewer ID pages.');
  } finally { await task.destroy(); }
}
