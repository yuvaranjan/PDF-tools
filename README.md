# PDF Tools

Client-side PDF utilities that run in your browser. Files stay on your device and are never uploaded.

## Tools

### Organize
- **Merge PDF** — combine multiple PDFs and reorder files
- **Split & Extract** — pick pages, extract ranges, or split every N pages into a ZIP
- **Organize Pages** — reorder, rotate, duplicate, or delete pages
- **Resize Pages** — standardize mixed page sizes to A4, Letter, or Legal
- **N-Up Sheet** — place 2, 4, or 6 pages onto a single sheet
- **Reverse & Interleave** — reverse page order or mix odd/even scanned PDFs
- **Blank Page Remover** — detect and remove empty or near-white pages

### Convert
- **Camera Scan to PDF** — capture document photos with contrast or B&W cleanup
- **Images to PDF** — convert JPG, PNG, or WebP images into a PDF
- **Markdown / Text to PDF** — format plain text or Markdown notes into a PDF
- **PDF to Images** — export pages as PNG or JPG (single file or ZIP)
- **Extract Images** — pull embedded images out of a PDF as PNG
- **Extract Text** — pull selectable text to copy or download as `.txt`

### Edit
- **Header & Footer** — add left/center/right text with `{page}`, `{total}`, `{date}`
- **Fill & Flatten Forms** — fill interactive AcroForm fields and optionally flatten
- **Annotate & Redact** — place text notes, highlights, or black redaction boxes
- **Sign PDF** — draw, type, or upload a signature and place it on any page
- **Page Numbers** — stamp page numbers in 6 positions
- **Watermark** — text or image overlay, centered or tiled
- **Crop Pages** — trim margins on one page or all pages
- **Bookmarks** — view, add, reorder, or edit the PDF outline
- **Metadata** — view, edit, or strip PDF metadata

### Optimize
- **Compress PDF** — lossless metadata cleanup or JPEG page rasterization presets
- **Grayscale / B&W** — convert color PDFs to grayscale or high-contrast black & white

### Utilities
- **Inspect PDF** — view page dimensions, rotation angles, and document info
- **Compare PDFs** — visual pixel diff, side-by-side view, and text diff
- **Batch Mode** — apply compress, grayscale, numbers, watermark, or metadata strip to multiple PDFs

Output PDFs can be sent directly from one tool to another without downloading and re-uploading.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Static output is written to `dist/` and deployed to GitHub Pages via `.github/workflows/deploy.yml`.
