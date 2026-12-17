# 대표 이미지 자동 생성

기본 방법은 [chatgpt-prompts.md](chatgpt-prompts.md)의 ChatGPT 4번 요청이다. 이 문서는 그 결과가 마음에 들지 않을 때 쓰는 대안이다.

118개 지역의 대표 이미지를 Cloudflare Workers AI 무료 사용량으로 만드는 방법이다. 그림체 규칙은 [map-visual-style](../../decisions/map-visual-style.md), 지역별 묘사는 [image-prompts.md](image-prompts.md)의 Subject 문장을 쓴다. 기준 샘플 세 장(POI008, POI060, POI120)은 스크립트가 그대로 복사한다.

## 방식

- 모델: `@cf/black-forest-labs/flux-2-klein-4b`. 요청마다 `style-samples/b-*.png` 세 장을 참고 이미지로 함께 보내 그림체를 맞춘다.
- 비용: 0원. Workers Free 플랜은 하루 10,000 neurons가 무료이고, 넘으면 요금이 붙지 않고 요청이 실패한다. 1024px 한 장(참고 이미지 3장 포함)이 약 120 neurons라서 하루 80장 안팎을 만든다. 118장은 이틀에 걸쳐 끝난다.
- 무료 사용량은 매일 09:00(한국 시간, 00:00 UTC)에 다시 채워진다.
- 결과는 `images/POI###.png`(1024px, 흰 배경)로 저장된다. 이미 있는 파일은 건너뛰므로 중간에 멈춰도 같은 명령으로 이어서 실행한다.

## 사용자가 할 일

1. https://dash.cloudflare.com/sign-up 에서 무료 계정을 만든다. 결제 수단은 넣지 않는다.
2. 대시보드에서 Account ID를 복사한다(계정 홈 오른쪽 또는 Workers AI 화면).
3. My Profile → API Tokens → Create Token에서 "Workers AI" 템플릿으로 토큰을 만든다.
4. 저장소 루트의 `.env.local`에 두 값을 넣는다. 이 파일은 git에 올라가지 않는다.

   ```
   CLOUDFLARE_ACCOUNT_ID=복사한_Account_ID
   CLOUDFLARE_API_TOKEN=만든_토큰
   ```

5. 먼저 두 장만 시험으로 만든다. 결과를 에이전트에게 보여 주고 그림체를 확인받는다.

   ```powershell
   bun scripts/generate-place-images.ts --only POI001,POI014
   ```

6. 괜찮으면 전체를 만든다. 무료 사용량이 바닥나면 스크립트가 알려 주고 멈춘다. 다음 날 09:00 이후 같은 명령을 한 번 더 실행한다.

   ```powershell
   bun scripts/generate-place-images.ts
   ```

정리하면 계정·토큰 준비 한 번, 시험 실행 한 번, 전체 실행 두 번(이틀)이다.

## 다시 만들기

지역이 다르게 그려졌거나 글자가 들어간 그림은 그 지역만 다시 만든다.

```powershell
bun scripts/generate-place-images.ts --only POI014,POI033 --force
```

Subject 문장을 고쳐야 하면 `image-prompts.md` 표를 고친 뒤 같은 명령을 실행한다. `--dry-run`을 붙이면 API를 부르지 않고 보낼 프롬프트만 출력한다.

## 검토한 다른 방법

- ChatGPT 한 장에 30곳 묶음(요청 4번, 기본 방법으로 채택): 무료 플랜의 이미지 한도는 공개 숫자가 없고 하루 2–3장 정도라는 보고가 많다. 1536×1024 한 장을 6×5로 나누면 칸이 약 250×200px라 지역 상세의 큰 이미지로 쓰기 어렵고, 묘사 30개를 한 번에 주면 지역이 섞이거나 빠질 가능성이 크다.
- ChatGPT 한 메시지에서 여러 장 받기: Images 2.0(2026년 4월)의 "생각하며 만들기"에서 한 번에 최대 8장까지 낼 수 있다는 소개가 있지만, 유료 플랜 기능으로 보도됐고 공식 도움말에서 무료 플랜 지원을 확인하지 못했다. 8장씩이어도 118곳에는 15번이 넘게 필요하다.
- Gemini API: 이미지 생성 모델은 무료 등급이 없다(유료 키 필요).
- Pollinations: 키 없이 쓰는 이미지 모델은 하나뿐이고 IP별로 느리게 제한되며, 참고 이미지 입력은 유료 포인트가 드는 모델에서만 된다. 무료 등급 결과에 워터마크가 붙을 수 있다.
- Cloudflare의 `flux-2-klein-9b`는 품질이 더 높을 수 있지만 장당 약 1,400 neurons라 하루 7장밖에 만들지 못한다.

## 근거 (2026-12-17 확인)

- Workers AI 요금과 무료 사용량: https://developers.cloudflare.com/workers-ai/platform/pricing/
- FLUX.2 klein 4B 출시 안내(multipart 입력, 참고 이미지 최대 4장, 각 512×512 미만, steps 4 고정): https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/
- 모델 정보(약관 링크, 데이터 보관 안 함): https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/
