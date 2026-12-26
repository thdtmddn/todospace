# TodoSpace (`todospace`)

**"쉬운 사용방법과 경험으로 체계적이고 구체적인 작업 관리를 할 수 있다"** 를 목표로 하는 To-Do List 웹 애플리케이션입니다.

## 기술 스택

- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI**: React 19, TypeScript, Tailwind CSS v4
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

- 프로젝트 원칙, 폴더 구조, Supabase/Git 컨벤션은 [AGENTS.md](./AGENTS.md)를 참고하세요.
