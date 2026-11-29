# 프로젝트 너무도 먼 연출 — 2.5D 무대 & 조명 스튜디오

## 파일 구조 및 역할 (수정 시 반드시 해당 파일만 열 것)
- `index.html` 전체 레이아웃, 4탭 인스펙터 HTML 구조
- `style.css` 종이 질감 카드, 버튼, 인쇄 스타일, 모바일 레이아웃(`body.is-mobile` 아래 규칙만)
- `css/tailwind.css` 앱이 쓰는 Tailwind 유틸리티(오프라인용, CDN 대신). 손으로 고치지 말 것. `style.css` **뒤에** 로드(유틸리티가 이김)
- `tools/tailwind_css.js` + `tools/tailwind_extract_console.js` `css/tailwind.css` 다시 뽑는 도구(사용법은 파일 머리말)
- `tests/shadow_smoke.js` 그림자 회귀 검사(앱 콘솔에서 실행 → `pass: true`)
- `js/state_rigging.js` 3D 좌표 투영(`project3D`), `stageState` 저장소, UndoRedo, 에어리어배관 좌표 계산, 로컬 서버 연동(`initLocalFsBackend`)
- `js/optics_physics.js` 애니메이션 루프, 그룹 체이스, 3D 그림자 투영, 나무말 광원 음영 계산 (무거운 연산 구역 — 조명 물리 수정 외에는 열지 말 것)
- `js/stage_renderer.js` 나무말·소품·실물조명 그리기, 2D 플롯, 조도(Lux) 히트맵, 매직시트, 스테이지미니맵 렌더링
- `js/console_ui.js` 서브마스터, 채널그룹 콘솔, 일괄편집, 배관 빌더 UI 및 `syncUIFromState`, 인물 이미지 처리(배경 제거·얼굴 마스크), PNG 촬영 출력, 시점 조종판(`#ui-nav-hud`)
- `js/slides_input.js` 포인터(마우스·터치) 드래그, 360° 시점 회전줌, 두 손가락 확대·이동, 모바일 하단 시트, 10장 기본 슬라이드, 페이드 큐, JSON 입출력, 단축키, 프로젝트 폴더 저장/열기
- `js/guide_helper.js` 도우미 패널(하고 싶은 일·용어·단축키·검색), 버튼 짚어 주기, 따라 하기 투어(6단계), 접는 "자세히" 칸(`data-fold`). 앱 상태는 읽기만 함. 안내 항목은 `TASKS`/`TERMS`/`KEYS` 배열 — 버튼 위치가 바뀌면 여기 `target`도 고칠 것. 맨 마지막에 로드되는 유일한 추가 JS 파일
- `js/vendor/three.min.js` three.js r160 (3D 대도구 렌더용, 수정 금지)
- `server/local_server.ps1` 로컬 서버 (Windows PowerShell, 설치 불필요, 포트 8765) — 정적 파일 + `/api/*` (assets·projects·exports 폴더 입출력)
- `너먼연_실행.bat` 원클릭 실행기 (서버가 꺼져 있으면 켜고 Chrome/Edge `--app` 창으로 열기)
- 데이터 폴더: `assets/pawns|backdrops|props` (이미지 + `<id>.json`), `projects/` (`_autosave.json` 자동저장), `exports/`
- 모바일: 폭 768px 미만(또는 가로로 눕힌 폰)이면 `body.is-mobile` + 인스펙터가 하단 시트(`body[data-sheet]` peek/half/full). PC 레이아웃은 바뀌지 않음
- 폰 주소: https://range0404-svg.github.io/too-far-stage/ (GitHub `range0404-svg/too-far-stage` 공개 저장소, `main`에 푸시하면 1분 안에 반영). `assets/`·`projects/`·`exports/`·`versions/`는 `.gitignore`로 올리지 않음
- 홈 화면 앱(PWA): `manifest.json` + `sw.js` + `icons/`. localhost에서는 등록 안 함. 앱 파일을 바꾸면 `sw.js`의 `CACHE` 이름을 올릴 것(안 올려도 네트워크 우선이라 반영은 됨)
- `web_upload/` 다른 정적 호스팅(Netlify 등)용 사본(`index.html`, `style.css`, `css/`, `manifest.json`, `sw.js`, `icons/`, `js/`). 쓸 때는 다시 복사
- 오프라인: 스타일은 `css/tailwind.css`(로컬), 글꼴만 Google Fonts — 인터넷이 없으면 기기 글꼴(맑은 고딕 등)로 대체
- 저장 계층: 서버가 있으면 `window.USE_LOCAL_FS = true` → PC 폴더, 없으면(폰·정적 호스팅) 장표·나무말·소품 보관함은 IndexedDB(`initBigStore`, 열리지 않으면 localStorage). 메모리 속 보관함 형식(data: URL)은 두 모드 동일

## 작업 철칙
- 지시받은 기능과 직접 관련된 1~2개 파일만 읽고 수정하라.
- 기존 전역 함수명과 `stageState` 데이터 구조를 임의로 변경하지 마라.
- 새 UI 색은 `style.css`의 `:root` 토큰(`--ink`, `--ink-2`, `--accent`, `--accent-soft`, `--danger`)만 쓴다. 영역마다 주 버튼(`btn-primary`)은 1개.
- 사용자/불러온 텍스트를 innerHTML·SVG에 넣을 때는 `escHtml()`(인물 이름은 `escapePawnLabelText()`).
- Tailwind 클래스는 `css/tailwind.css`에 있는 것만 적용된다. 새 클래스를 쓰면 `tools/tailwind_css.js`로 다시 뽑거나, `style.css`에 직접 규칙을 쓴다.