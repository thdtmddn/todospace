# AGENTS.md

이 문서는 이 프로젝트에서 작업하는 AI 에이전트와 개발자가 따라야 할 제품 목표, 기술 스택, 폴더 구조 및 개발 원칙을 정의합니다.

## 1. 프로젝트 개요 및 핵심 목표

- **프로젝트**: TodoSpace (`todospace`) — To-Do List 웹 애플리케이션
- **해결하려는 문제**: 기존 To-Do List는 *체계적인 작업 관리를 하려면 어렵고 복잡한 초기 세팅이 필요하다*는 한계가 있습니다.
- **핵심 목표**: **"쉬운 사용방법과 경험으로 체계적이고 구체적인 작업 관리를 할 수 있다"**
  - 복잡한 사전 설정 없이 누구나 즉시 작업을 기록하고 관리할 수 있어야 합니다.
  - 단순한 입력에서 출발해, 필요에 따라 작업을 구조화·세분화(하위 작업, 일정, 우선순위, 맥락 등)할 수 있는 **점진적 구체화(Progressive Disclosure)** UX를 지향합니다.
- **플랫폼 로드맵**:
  1. **1단계 (현재)**: Next.js 기반 **데스크톱(컴퓨터 화면) 웹** 우선 구현 (넓은 화면, 빠른 입력/정리, 키보드 친화적 UX)
  2. **2단계 (추후)**: **모바일 버전** 확장 (도메인 로직·데이터 계층을 UI와 분리하여 재사용성 확보)

## 2. 기술 스택

- **Framework**: Next.js 16 (App Router, `src/` 디렉터리 구조, Turbopack)
- **UI**: React 19, TypeScript, Tailwind CSS v4
- **Backend / Auth / Database**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Linting**: ESLint (`eslint-config-next`)
- **Package Manager**: `npm` (lockfile: `package-lock.json` 커밋 유지)

## 3. 표준 프로젝트 폴더 구조

Next.js App Router 표준 구조를 유지합니다. 임의로 최상위 폴더를 늘리지 않고 아래 역할에 맞춰 파일을 배치합니다.

```text
todospace/
├── AGENTS.md                 # 프로젝트 가이드 및 에이전트 지침
├── .env.example              # 필요한 환경변수 목록 템플릿 (Git 포함)
├── .env.local                # 로컬 환경변수 및 키 (Git 제외)
├── next.config.ts            # Next.js 설정
├── package.json
├── tsconfig.json
├── public/                   # 정적 파일 (이미지, 아이콘 등)
└── src/
    ├── proxy.ts              # Next.js 16 요청 프록시 (Supabase Auth 세션 갱신)
    ├── app/                  # App Router 페이지, 레이아웃, Route Handlers
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── globals.css
    ├── components/           # 재사용 가능한 UI 컴포넌트
    ├── lib/                  # 외부 연동 클라이언트 및 공통 비즈니스 로직
    │   └── supabase/
    │       ├── client.ts     # Client Component용 Supabase 클라이언트
    │       ├── server.ts     # Server Component / Server Action / Route Handler용 클라이언트
    │       └── proxy.ts      # 세션 갱신 로직
    └── types/                # 도메인 타입 및 Supabase DB 타입 정의
```

## 4. 개발 및 아키텍처 원칙

### UX 및 제품 설계
- **낮은 진입 장벽**: 사용 시작 시 복잡한 보드/프로젝트/필드 세팅을 강요하지 않습니다.
- **체계적·구체적 관리의 자연스러운 유도**: 기본 화면은 간결하게 유지하되, 작업을 쪼개거나 일정·상태·우선순위를 부여하는 흐름이 직관적이어야 합니다.
- **데스크톱 우선 + 모바일 확장성**: 1단계에서는 데스크톱 화면 경험을 최우선으로 설계하되, 데이터 접근·도메인 모델(`src/lib`, `src/types`)은 플랫폼에 종속되지 않도록 UI 컴포넌트와 분리합니다.

### Next.js & React
- 기본적으로 **Server Components**를 사용하고, 브라우저 이벤트·상태 관리가 필요한 말단 컴포넌트에만 `'use client'`를 선언합니다.
- 경로 별칭은 `@/*` (`src/*`)를 일관되게 사용합니다.
- TypeScript `strict` 모드를 유지하고 `any` 사용을 지양합니다.

### Supabase & 보안
- **클라이언트 분리**:
  - 브라우저 코드: `@/lib/supabase/client`의 `createClient()` 사용
  - 서버 코드 (RSC, Server Actions, Route Handlers): `@/lib/supabase/server`의 `await createClient()` 사용
- **환경변수**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `service_role` 또는 비밀 키(secret key)는 절대로 `NEXT_PUBLIC_` 접두사를 붙이거나 클라이언트에 노출하지 않습니다.
- **인증 검증**: 서버에서 보호된 데이터나 페이지에 접근할 때 쿠키 값을 그대로 신뢰하지 않고 `supabase.auth.getClaims()`(또는 필요 시 `getUser()`)로 검증합니다.
- **Row Level Security (RLS)**:
  - `public` 스키마의 모든 테이블은 반드시 RLS를 활성화합니다.
  - deprecated된 `auth.role()` 대신 `TO authenticated`와 소유권 조건(`(select auth.uid()) = user_id`)을 함께 명시합니다.
  - `UPDATE` 정책에는 `USING`과 `WITH CHECK`를 모두 작성합니다.
  - `user_metadata`는 사용자가 수정 가능하므로 권한 판별에 사용하지 않습니다.

## 5. 개발 명령어 및 검증

```bash
npm run dev      # 로컬 개발 서버 실행 (http://localhost:3000)
npm run lint     # ESLint 정적 검사
npm run build    # 프로덕션 빌드 및 타입 검사
```

> **Windows PowerShell 참고**: 실행 정책으로 `npm` 스크립트가 차단될 경우 `npm.cmd` 또는 `npx.cmd`를 사용합니다.

작업 완료 전에는 반드시 `npm run lint`와 `npm run build`가 통과하는지 확인합니다.

## 6. Git 컨벤션

- **원격 저장소**: `https://github.com/thdtmddn/todospace.git`
- **브랜치**: 기본 브랜치는 `main`을 사용하며, 기능 단위로 브랜치(`feat/...`, `fix/...`)를 분리해 작업합니다.
- **커밋 메시지**: Conventional Commits 형식을 따릅니다.
  - `feat:` 새로운 기능 추가
  - `fix:` 버그 수정
  - `refactor:` 기능 변경 없는 코드 구조 개선
  - `style:` UI/스타일 또는 포맷팅 변경
  - `docs:` 문서 수정
  - `chore:` 빌드, 패키지, 설정 변경
- `.env.local` 및 민감한 인증 정보는 절대 커밋하지 않습니다.
