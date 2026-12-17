<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 언어

모든 대화는 한글로 한다. 답변, 질문, 커밋 메시지, PR 문안까지 해당된다.

경로, 명령어, 식별자, 라이브러리 이름, 로그 인용은 원문을 유지한다.

# 프로젝트 스킬 설치 방식

- `.claude/skills/<name>`과 `.agents/skills/<name>`은 symlink 없이 실제 디렉터리 복사본으로 둔다. Git for Windows는 기본 설정에서 symlink를 경로 한 줄짜리 텍스트 파일로 받아 와서 Claude Code가 스킬을 읽지 못한다.
- 새로 설치할 때는 `skills add`에 `--copy`를 붙인다. 붙이지 않으면 symlink로 설치된다. `skills-lock.json`에 `installMode: copy`가 남아 있으면 `skills update`와 `skills install`도 복사로 설치한다.
- `update-project-skills` 등 스킬 본문이 `.claude/skills/<name>`을 symlink로 가정하거나 검증하더라도 이 방식이 우선한다.

# 화면 디자인

- Work that builds or reviews screens reads `DESIGN.md` first.

# 브라우저 검증

- 실행 중인 앱의 런타임 검증은 `next-dev-loop` 스킬(`/_next/mcp` + `agent-browser`)로 한다. 브라우저 확인을 요구하는 다른 스킬(`implement`, `build-prototype` 등)도 같은 도구를 쓴다.
- `agent-browser`를 세션에서 처음 쓰기 전에 `agent-browser skills get core`를 실행해 설치된 버전의 사용법을 읽고 따른다.
- Playwright(`e2e/*.spec.ts`, `bun run test:e2e`)는 반복 실행할 E2E 테스트 코드 전용이다. 런타임 검증을 Playwright 스크립트로 대신하지 않는다.

<!-- BEGIN:kakao-maps-live-docs -->
# Kakao Maps JavaScript API

- 카카오맵 지도 작업을 시작할 때 공식 문서를 그때그때 열어 읽는다: 시작하기 https://apis.map.kakao.com/web/guide/ , API 문서 https://apis.map.kakao.com/web/documentation/ , 예제 https://apis.map.kakao.com/web/sample/ , 쿼터 https://developers.kakao.com/docs/ko/getting-started/quota
- 2026-12-17 확인 기준으로 카카오 공식 Skill과 `llms.txt`는 없고, 시작하기 문서에 공식 npm 패키지 안내도 없다. `react-kakao-maps-sdk` 같은 래퍼는 커뮤니티 패키지이므로 공식 문서로 간주하지 않는다.
- SDK는 `dapi.kakao.com/v2/maps/sdk.js`를 스크립트로 불러오므로 설치 버전이 따로 없다. 문서 내용과 실제로 불러온 SDK의 동작이 다르면 실제 동작을 기준으로 확인하고 차이를 보고한다.
<!-- END:kakao-maps-live-docs -->
