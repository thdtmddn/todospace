# TodoSpace (`todospace`)

## 프로젝트 개요와 핵심 목표

- **프로젝트**: TodoSpace(`todospace`) — 할 일 목록 웹 애플리케이션
- **문제**: 기존 할 일 앱은 *할 일을 체계적으로 관리하려면 복잡하고 어려운 초기 설정*이 필요한 경우가 많습니다.
- **핵심 목표**: **"쉽고 직관적인 사용 경험으로 체계적이고 세밀한 할 일 관리를 가능하게 한다."**
  - 누구나 복잡한 사전 설정 없이 바로 할 일을 적고 정리할 수 있어야 합니다.
  - **점진적 공개(Progressive Disclosure)** 를 따릅니다: 최소한의 입력으로 가볍게 시작하고, 필요할 때만 자연스럽게 구조를 더해 다듬습니다(하위 작업, 일정, 우선순위, 맥락 등).
- **플랫폼 로드맵**:
  1. **1단계**: Next.js **데스크톱 웹**(넓은 화면 배치, 빠른 입력·정리, 키보드 친화적).
  2. **2단계(현재)**: 같은 주소로 접속하는 **모바일 웹**. 휴대폰이면 모바일 전용 화면이 나오고, 도메인 로직과 데이터 계층은 데스크톱과 함께 씁니다. 화면 구성은 [docs/mobile-ui.md](./docs/mobile-ui.md)에 있습니다.

## 기술 스택

- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI**: React 19, TypeScript, Tailwind CSS v4, shadcn/ui, ReUI
- **Backend / Auth / DB**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)

## 시작하기

개발은 내 PC에서 돌리는 로컬 Supabase를 사용합니다. [Docker Desktop](https://www.docker.com/products/docker-desktop/)이 실행 중이어야 합니다.

1. 의존성 설치와 로컬 DB 실행
   ```bash
   npm install
   npm run db:start
   ```
2. 환경변수 파일 생성
   ```bash
   cp .env.example .env.local
   ```
   `.env.local`에 `npm run db:start`가 알려 준 API URL과 Publishable key를 입력합니다.
3. 개발 서버 실행
   ```bash
   npm run dev
   ```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인할 수 있습니다. 로컬 DB 관리 화면은 [http://localhost:54323](http://localhost:54323)입니다.

- `npm run db:stop`: 로컬 DB 끄기 (데이터는 남습니다)
- `npm run db:reset`: 로컬 DB를 지우고 `supabase/migrations/`로 다시 만들기

## 브랜치와 DB

| 브랜치 | 용도 | DB |
|---|---|---|
| `main` | 개발 | 로컬 Supabase |
| `publish` | 배포 (Vercel) | 클라우드 Supabase `todospace` |

배포할 때는 `main`을 `publish`에 올립니다.

```bash
git push origin main:publish
```

테이블 구조를 바꿀 때는 `supabase/migrations/`에 SQL 파일을 추가해 로컬에서 확인하고, **배포하기 전에** 같은 SQL을 실사용 DB에도 적용합니다.

## 문서

- 개발 원칙과 Supabase/Git 컨벤션은 [AGENTS.md](./AGENTS.md)를 참고하세요.
- 모바일 화면의 구성과 손가락 조작은 [docs/mobile-ui.md](./docs/mobile-ui.md)를 참고하세요.
