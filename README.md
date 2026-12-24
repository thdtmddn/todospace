# TodoSpace (`todospace`)

**"쉬운 사용방법과 경험으로 체계적이고 구체적인 작업 관리를 할 수 있다"** 를 목표로 하는 To-Do List 웹 애플리케이션입니다.

## 기술 스택

- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI**: React 19, TypeScript, Tailwind CSS v4
- **Backend / Auth / DB**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)

## 시작하기

1. 환경변수 파일 생성
   ```bash
   cp .env.example .env.local
   ```
   `.env.local`에 Supabase 프로젝트의 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 입력합니다.

2. 의존성 설치 및 개발 서버 실행
   ```bash
   npm install
   npm run dev
   ```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인할 수 있습니다.

## 문서

- 프로젝트 원칙, 폴더 구조, Supabase/Git 컨벤션은 [AGENTS.md](./AGENTS.md)를 참고하세요.
