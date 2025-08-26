'use client'

import { createContext, useContext, useCallback, useState, ReactNode } from 'react'
import ToastContainer, { ToastMessage } from '@/components/ToastContainer'
import { ToastType } from '@/components/Toast'

interface ToastContextType {
  showToast: (type: ToastType, title: string, message: string, duration?: number) => void
  showSuccess: (title: string, message: string, duration?: number) => void
  showError: (title: string, message: string, duration?: number) => void
  showWarning: (title: string, message: string, duration?: number) => void
  showInfo: (title: string, message: string, duration?: number) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback((type: ToastType, title: string, message: string, duration = 5000) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9)
    const newToast: ToastMessage = {
      id,
      type,
      title,
      message,
      duration
    }
    
    setToasts((prev) => [...prev, newToast])
  }, [])

  const showSuccess = useCallback((title: string, message: string, duration = 5000) => {
    showToast('success', title, message, duration)
  }, [showToast])

  const showError = useCallback((title: string, message: string, duration = 5000) => {
    showToast('error', title, message, duration)
  }, [showToast])

  const showWarning = useCallback((title: string, message: string, duration = 5000) => {
    showToast('warning', title, message, duration)
  }, [showToast])

  const showInfo = useCallback((title: string, message: string, duration = 5000) => {
    showToast('info', title, message, duration)
  }, [showToast])

  const contextValue: ToastContextType = {
    showToast,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}