'use client'

import { useEffect, useState } from 'react'
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon, ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/outline'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

interface ToastProps {
  id: string
  type: ToastType
  title: string
  message: string
  duration?: number
  onRemove: (id: string) => void
}

export default function Toast({ id, type, title, message, duration = 5000, onRemove }: ToastProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    // 애니메이션을 위해 약간의 지연 후 표시
    const showTimer = setTimeout(() => setIsVisible(true), 100)
    
    // 자동으로 사라지도록 타이머 설정
    const hideTimer = setTimeout(() => {
      handleRemove()
    }, duration)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [duration, id])

  const handleRemove = () => {
    setIsLeaving(true)
    setTimeout(() => {
      onRemove(id)
    }, 300) // 애니메이션 시간과 맞춤
  }

  const getToastStyles = () => {
    switch (type) {
      case 'success':
        return {
          background: 'bg-green-50 border-green-200',
          icon: CheckCircleIcon,
          iconColor: 'text-green-600',
          titleColor: 'text-green-800',
          messageColor: 'text-green-700'
        }
      case 'error':
        return {
          background: 'bg-red-50 border-red-200',
          icon: XCircleIcon,
          iconColor: 'text-red-600',
          titleColor: 'text-red-800',
          messageColor: 'text-red-700'
        }
      case 'warning':
        return {
          background: 'bg-yellow-50 border-yellow-200',
          icon: ExclamationTriangleIcon,
          iconColor: 'text-yellow-600',
          titleColor: 'text-yellow-800',
          messageColor: 'text-yellow-700'
        }
      case 'info':
        return {
          background: 'bg-blue-50 border-blue-200',
          icon: InformationCircleIcon,
          iconColor: 'text-blue-600',
          titleColor: 'text-blue-800',
          messageColor: 'text-blue-700'
        }
    }
  }

  const styles = getToastStyles()
  const Icon = styles.icon

  return (
    <div
      className={`
        max-w-sm w-full ${styles.background} border rounded-lg shadow-lg p-4 mb-4
        transform transition-all duration-300 ease-in-out
        ${isVisible && !isLeaving ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <Icon className={`h-5 w-5 ${styles.iconColor}`} />
        </div>
        <div className="ml-3 w-0 flex-1">
          <p className={`text-sm font-medium ${styles.titleColor}`}>
            {title}
          </p>
          <p className={`mt-1 text-sm ${styles.messageColor}`}>
            {message}
          </p>
        </div>
        <div className="ml-4 flex-shrink-0 flex">
          <button
            className={`rounded-md inline-flex ${styles.messageColor} hover:${styles.titleColor} focus:outline-none focus:ring-2 focus:ring-offset-2`}
            onClick={handleRemove}
          >
            <span className="sr-only">닫기</span>
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}