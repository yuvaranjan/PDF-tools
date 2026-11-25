import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from 'react'

interface FileTransferContextValue {
  sendFile: (file: File) => void
  consumeFile: () => File | null
}

const FileTransferContext = createContext<FileTransferContextValue | null>(null)

export function FileTransferProvider({ children }: { children: ReactNode }) {
  const pendingRef = useRef<File | null>(null)

  const sendFile = useCallback((file: File) => {
    pendingRef.current = file
  }, [])

  const consumeFile = useCallback(() => {
    const file = pendingRef.current
    pendingRef.current = null
    return file
  }, [])

  return (
    <FileTransferContext.Provider value={{ sendFile, consumeFile }}>
      {children}
    </FileTransferContext.Provider>
  )
}

export function useFileTransfer() {
  const ctx = useContext(FileTransferContext)
  if (!ctx) {
    throw new Error('useFileTransfer must be used within FileTransferProvider')
  }
  return ctx
}
