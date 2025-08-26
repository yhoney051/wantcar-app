# 개발 환경 가이드

## 환경 정보
- **OS**: Windows 10
- **터미널**: PowerShell (깃배시 아님)
- **프레임워크**: Next.js 14
- **데이터베이스**: Supabase

## 주요 명령어

### 1. 포트 정리 (서버 충돌 시)
```powershell
npx kill-port 3000 3001
```

### 2. Next.js 캐시 삭제 (파일 잠금 오류 시)
```powershell
Remove-Item -Recurse -Force .next
```

### 3. 개발 서버 실행
```powershell
npm run dev
```

### 4. 한 번에 실행 (캐시 삭제 + 서버 실행)
```powershell
rimraf .next && npm run dev
```

## 자주 발생하는 문제와 해결방법

### 1. 포트 충돌 (Port 3000 is in use)
```powershell
npx kill-port 3000 3001
```

### 2. 파일 잠금 오류 (File lock error on Windows)
```powershell
Remove-Item -Recurse -Force .next
npm run dev
```

### 3. 무한 로딩 (Too many re-renders)
- `router.push()` 호출을 `useEffect` 내부로 이동
- `setState` 호출을 렌더링 단계에서 제거

### 4. 서버 연결 거부 (ERR_CONNECTION_REFUSED)
```powershell
npx kill-port 3000 3001
Remove-Item -Recurse -Force .next
npm run dev
```

## 테스트 계정

### 테스트 계정 생성
```powershell
# PowerShell에서 API 호출
powershell -Command "Invoke-RestMethod -Uri 'http://localhost:3000/api/test/bulk-ensure' -Method POST -TimeoutSec 30 | ConvertTo-Json -Compress"
```

### 테스트 계정 정보
- **딜러**: `dealer@test.com` / `123456`
- **구매자**: `buyer@test.com` / `123456`

## 중요 사항

1. **PowerShell 사용**: Windows 환경에서는 반드시 PowerShell을 사용
2. **캐시 관리**: `.next` 폴더 삭제로 대부분의 문제 해결 가능
3. **포트 관리**: 3000, 3001 포트 충돌 시 `npx kill-port` 사용
4. **파일 잠금**: Windows 파일 시스템 특성상 `.next` 폴더 삭제가 필요

## 다른 AI에게 전달할 내용

```
사용자 환경: Windows 10
터미널: PowerShell (깃배시 아님)
주요 명령어: npx kill-port, Remove-Item -Recurse -Force .next, npm run dev
문제 해결: 포트 충돌, 파일 잠금, Next.js 캐시 문제
프레임워크: Next.js 14
데이터베이스: Supabase
```


