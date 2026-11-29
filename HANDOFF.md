# HANDOFF (최종 갱신: 2026-11-29)

## 1. 현재 상태 1줄 요약
- 마지막 세이브포인트: GitHub `range0404-svg/too-far-stage` `main` (공개) · 로컬 사본 `versions/v13_모바일단독_2026-11-28`
- 실행 상태: 정상. PC = `너먼연_실행.bat`(로컬 서버 8765) · 폰 = https://range0404-svg.github.io/too-far-stage/ (홈 화면 앱 설치 가능)

## 2. 최근 완료한 작업 (v13 + 보강)
- [완료] 모바일 레이아웃(하단 시트)·터치(드래그·핀치) — `style.css`, `js/slides_input.js`, `index.html`
- [완료] 폰 저장소 IndexedDB(`initBigStore`/`bigStoreGet`/`bigStoreSet`) — `js/state_rigging.js`
- [완료] PWA — `manifest.json`, `sw.js`, `icons/` (localhost에서는 서비스 워커 등록 안 함)
- [완료] 로컬 서버 보안: 교차 사이트 POST 403, 64MB 초과 413, 프로젝트 저장 원자화 — `server/local_server.ps1`
- [완료] 사용자 텍스트 이스케이프 `escHtml()` (장표 제목·조명/그룹/서브마스터/퀵룩 이름) — 4개 JS
- [완료] 장표 삭제·교보재 초기화 확인창, 매직시트 바깥 클릭 닫기, 알림 문구 느낌표 정리
- [완료] v14 도우미·따라 하기 투어·바깥 틀 리뉴얼 — `js/guide_helper.js`(새로), `index.html`, `style.css`
- [완료] v15 오프라인 실행(Tailwind → css/tailwind.css)
- [완료] v14.5 랜턴 바닥 그림자·배경막 구역 이름·알림 이모지 정리·새 버전 배너
- [완료] v14.3 그림자(실물 조명·옆 조명), v14.4 리뉴얼 3차(자주 쓰는 구역 위로·용어 툴팁)
- [완료] v14.1 리뉴얼 2차: 도구 패널 글자 3단계·구역 색 통일·제목/버튼 쉬운 말 — `style.css`(맨 아래 블록), `index.html`

## 3. 확정된 설계 규칙 (임의 변경 금지)
- 기존 전역 함수명과 `stageState` 구조 유지. JS는 6개 순서 로드(마지막 `guide_helper.js`), 더 늘리지 않음
- 버튼·패널 위치를 바꾸면 `guide_helper.js`의 `TASKS`/`TOUR` `target` 선택자도 함께 고칠 것
- 모바일 규칙은 `body.is-mobile` 아래에만. PC 레이아웃 불변
- 사용자/불러온 텍스트를 innerHTML·SVG에 넣을 때는 `escHtml()` (인물 이름은 `escapePawnLabelText()`)
- 저장: 서버 있으면 PC 폴더(`USE_LOCAL_FS`), 없으면 IndexedDB(실패 시 localStorage). 장표 구조는 두 모드 동일
- 개인 데이터(`assets/`, `projects/`, `exports/`, `versions/`, `backup/`)는 `.gitignore` — 절대 커밋 금지
- 커밋 작성자: noreply 주소(저장소 로컬 git config). 푸시하면 Pages 1분 내 반영

## 4. 지금 바로 시작할 다음 작업 (Next First Step)
- 1순위: 실제 폰·PC에서 투어·도우미 써 보고 어색한 문구·위치 수정, 실기기 설치·오프라인 확인
- 그림자를 고치면 `tests/shadow_smoke.js`를 앱 콘솔에서 돌려 pass: true 확인
- 2순위: PARKING_LOT의 큰 작업 중 하나 고르기 (오프라인 실행, 폰↔PC 동기화, console_ui.js 분할 등)
- 완료 검증 기준: 투어 6단계 실제 조작으로 통과, 도우미 25개 항목이 모두 버튼을 짚음, 콘솔 에러 0

## 5. 미해결 이슈 및 주차장 메모
- 실기기 미검증(에뮬레이션·합성 터치로만 확인). 시트 안 작은 버튼은 40px 미만 그대로
- 아이폰 홈 화면 앱은 Safari와 저장소가 분리됨(사용자 안내 필요)
- Tailwind는 css/tailwind.css로 고정(v15) — 새 클래스는 tools/tailwind_css.js로 다시 뽑아야 적용됨
- 서버 첫 기동 때 `Write ... Content-Length` 로그 1회(재현 안 됨)
- 보류 아이디어(구현 금지): `PARKING_LOT.md` 참고
