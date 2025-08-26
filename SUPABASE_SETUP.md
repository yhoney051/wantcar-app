# WantCar 앱 Supabase 설정 가이드

이 가이드는 WantCar 앱을 Mock 데이터에서 실제 Supabase 데이터베이스로 마이그레이션하는 방법을 설명합니다.

## 1. Supabase 프로젝트 설정

### 1.1 API 키 확인
1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택: `wantcar` (https://gkhragajudaweahuxupx.supabase.co)
3. Settings > API로 이동
4. 다음 키들 복사:
   - `anon public` key
   - `service_role` key (⚠️ 비밀 유지 필요)

### 1.2 환경변수 설정
`.env.local` 파일의 다음 값들을 실제 키로 교체:

```bash
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL="https://gkhragajudaweahuxupx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="실제_ANON_KEY_여기에_입력"
SUPABASE_SERVICE_ROLE_KEY="실제_SERVICE_ROLE_KEY_여기에_입력"

# 데이터베이스 URL (선택사항 - Prisma 사용시)
DATABASE_URL="실제_데이터베이스_연결_문자열"
DIRECT_URL="실제_직접_연결_문자열"
```

## 2. 데이터베이스 스키마 생성

### 2.1 SQL 스크립트 실행
Supabase Dashboard에서 SQL Editor로 이동하여 다음 파일들을 **순서대로** 실행:

1. `supabase/migrations/001_enums_and_extensions.sql` - 확장 기능 및 ENUM 타입 생성
2. `supabase/migrations/002_create_tables.sql` - 테이블 생성
3. `supabase/migrations/003_create_indexes_and_triggers.sql` - 인덱스 및 트리거 생성
4. `supabase/migrations/004_enable_rls_and_policies.sql` - Row Level Security 설정
5. `supabase/migrations/005_seed_data.sql` - 초기 테스트 데이터 삽입

⚠️ **중요**: 각 스크립트는 이전 스크립트가 성공적으로 실행된 후에 실행해야 합니다.

### 2.2 Row Level Security (RLS) 확인
- 모든 테이블에 RLS가 활성화됨
- 사용자는 자신의 데이터만 접근 가능
- 딜러는 활성 차량 요청 조회 가능

## 3. Authentication 설정

### 3.1 Supabase Auth 설정
1. Authentication > Settings에서 이메일 확인 비활성화 (개발용)
2. Authentication > Providers에서 Email 활성화

### 3.2 NextAuth 통합
- NextAuth가 Supabase Auth와 통합됨
- 로그인/회원가입 시 자동으로 Supabase 사용자 생성
- JWT 토큰에 role 정보 포함

## 4. 테스트 계정

초기 설정 후 다음 계정으로 테스트:

### 구매자 계정
- 이메일: `buyer@test.com`
- 비밀번호: `123456`
- 역할: BUYER

### 딜러 계정  
- 이메일: `dealer@test.com`
- 비밀번호: `123456`
- 역할: DEALER

### 관리자 계정
- 이메일: `admin@test.com`
- 비밀번호: `123456`
- 역할: ADMIN

## 5. 개발 서버 실행

환경변수 설정 후:

```bash
npm run dev
```

## 6. 주요 변경사항

### 6.1 인증 시스템
- Mock 데이터 → Supabase Auth
- NextAuth가 Supabase와 통합
- 사용자 프로필이 별도 테이블에 저장

### 6.2 데이터베이스
- 메모리 저장소 → PostgreSQL (Supabase)
- UUID 기본키 사용
- Row Level Security 적용
- 자동 타임스탬프 및 트리거

### 6.3 API 라우트
- `/api/users` - Supabase 쿼리로 변경
- 향후 모든 API가 Supabase로 마이그레이션 예정

## 7. 다음 단계 (개발 계속)

1. **차량 요청 API 마이그레이션**
   - `/api/car-requests/*` 
   - Mock API → Supabase

2. **입찰 시스템 API 마이그레이션**
   - `/api/bids/*`
   - Mock API → Supabase

3. **실시간 알림 구현**
   - Supabase Realtime 활용
   - 새 입찰 알림, 상태 변경 알림

4. **파일 업로드 시스템**
   - Supabase Storage 활용
   - 차량 이미지, 프로필 이미지

5. **성능 최적화**
   - 데이터베이스 인덱스 최적화
   - 쿼리 성능 튜닝
   - 캐싱 전략

## 8. 문제 해결

### 8.1 연결 오류
- API 키가 올바른지 확인
- 환경변수가 정확히 설정되었는지 확인
- Supabase 프로젝트가 활성화되어 있는지 확인

### 8.2 인증 오류
- RLS 정책이 올바르게 설정되었는지 확인
- 사용자 테이블에 데이터가 있는지 확인
- NextAuth 세션 정보 확인

### 8.3 개발 팁
- Supabase Dashboard의 Table Editor에서 데이터 직접 확인 가능
- SQL Editor에서 쿼리 테스트 가능
- Logs 섹션에서 실시간 로그 확인

## 보안 주의사항

⚠️ **절대 공개하지 말아야 할 것들:**
- `SUPABASE_SERVICE_ROLE_KEY`
- 데이터베이스 비밀번호
- NextAuth Secret

✅ **공개해도 괜찮은 것들:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (RLS가 활성화된 경우)

---

문제가 있거나 추가 도움이 필요하면 언제든 문의하세요!