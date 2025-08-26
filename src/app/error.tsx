'use client'

export default function Error({ 
  error, 
  reset 
}: { 
  error: Error & { digest?: string }
  reset: () => void 
}) {
  return (
    <div style={{ padding: 24 }}>
      <h2>애플리케이션 오류</h2>
      <pre style={{ background: '#f5f5f5', padding: 16, borderRadius: 8 }}>
        {error?.message || '알 수 없는 오류가 발생했습니다.'}
      </pre>
      {error?.digest && (
        <p style={{ color: '#666', fontSize: '0.9em' }}>
          Error ID: {error.digest}
        </p>
      )}
      <button 
        onClick={() => reset()}
        style={{
          marginTop: 16,
          padding: '8px 16px',
          backgroundColor: '#0070f3',
          color: 'white',
          border: 'none',
          borderRadius: 4,
          cursor: 'pointer'
        }}
      >
        다시 시도
      </button>
    </div>
  )
}