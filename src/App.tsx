import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { FileTransferProvider } from './context/FileTransferContext'
import { Header } from './components/layout/Header'
import Home from './pages/Home'

const MergeTool = lazy(() => import('./tools/MergeTool'))
const SplitTool = lazy(() => import('./tools/SplitTool'))
const OrganizeTool = lazy(() => import('./tools/OrganizeTool'))
const ImagesToPdfTool = lazy(() => import('./tools/ImagesToPdfTool'))
const PdfToImagesTool = lazy(() => import('./tools/PdfToImagesTool'))
const ExtractTextTool = lazy(() => import('./tools/ExtractTextTool'))
const CompressTool = lazy(() => import('./tools/CompressTool'))
const PageNumbersTool = lazy(() => import('./tools/PageNumbersTool'))
const WatermarkTool = lazy(() => import('./tools/WatermarkTool'))
const SignTool = lazy(() => import('./tools/SignTool'))
const CropTool = lazy(() => import('./tools/CropTool'))
const MetadataTool = lazy(() => import('./tools/MetadataTool'))
const HeaderFooterTool = lazy(() => import('./tools/HeaderFooterTool'))
const ResizeTool = lazy(() => import('./tools/ResizeTool'))
const NUpTool = lazy(() => import('./tools/NUpTool'))
const ReverseInterleaveTool = lazy(() => import('./tools/ReverseInterleaveTool'))
const GrayscaleTool = lazy(() => import('./tools/GrayscaleTool'))
const BlankPagesTool = lazy(() => import('./tools/BlankPagesTool'))
const FormFillTool = lazy(() => import('./tools/FormFillTool'))
const AnnotateRedactTool = lazy(() => import('./tools/AnnotateRedactTool'))
const InspectTool = lazy(() => import('./tools/InspectTool'))
const ExtractImagesTool = lazy(() => import('./tools/ExtractImagesTool'))
const BookmarksTool = lazy(() => import('./tools/BookmarksTool'))
const CompareTool = lazy(() => import('./tools/CompareTool'))
const ScanToPdfTool = lazy(() => import('./tools/ScanToPdfTool'))
const TextToPdfTool = lazy(() => import('./tools/TextToPdfTool'))
const BatchTool = lazy(() => import('./tools/BatchTool'))

function RouteFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-500 dark:text-zinc-400">
      Loading tool...
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <FileTransferProvider>
        <HashRouter>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/merge" element={<MergeTool />} />
                  <Route path="/split" element={<SplitTool />} />
                  <Route path="/organize" element={<OrganizeTool />} />
                  <Route path="/images-to-pdf" element={<ImagesToPdfTool />} />
                  <Route path="/pdf-to-images" element={<PdfToImagesTool />} />
                  <Route path="/extract-text" element={<ExtractTextTool />} />
                  <Route path="/compress" element={<CompressTool />} />
                  <Route path="/page-numbers" element={<PageNumbersTool />} />
                  <Route path="/watermark" element={<WatermarkTool />} />
                  <Route path="/sign" element={<SignTool />} />
                  <Route path="/crop" element={<CropTool />} />
                  <Route path="/metadata" element={<MetadataTool />} />
                  <Route path="/header-footer" element={<HeaderFooterTool />} />
                  <Route path="/resize" element={<ResizeTool />} />
                  <Route path="/n-up" element={<NUpTool />} />
                  <Route path="/reverse-interleave" element={<ReverseInterleaveTool />} />
                  <Route path="/grayscale" element={<GrayscaleTool />} />
                  <Route path="/blank-pages" element={<BlankPagesTool />} />
                  <Route path="/forms" element={<FormFillTool />} />
                  <Route path="/annotate" element={<AnnotateRedactTool />} />
                  <Route path="/inspect" element={<InspectTool />} />
                  <Route path="/extract-images" element={<ExtractImagesTool />} />
                  <Route path="/bookmarks" element={<BookmarksTool />} />
                  <Route path="/compare" element={<CompareTool />} />
                  <Route path="/scan-to-pdf" element={<ScanToPdfTool />} />
                  <Route path="/text-to-pdf" element={<TextToPdfTool />} />
                  <Route path="/batch" element={<BatchTool />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </HashRouter>
      </FileTransferProvider>
    </ThemeProvider>
  )
}
