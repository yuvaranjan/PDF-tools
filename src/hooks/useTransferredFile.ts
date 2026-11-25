import { useEffect, useRef } from 'react'
import { useFileTransfer } from '../context/FileTransferContext'

export function useTransferredFile(onReceive: (files: File[]) => void) {
  const { consumeFile } = useFileTransfer()
  const onReceiveRef = useRef(onReceive)
  onReceiveRef.current = onReceive

  useEffect(() => {
    const transferred = consumeFile()
    if (transferred) {
      onReceiveRef.current([transferred])
    }
  }, [consumeFile])
}
