    // ============================================================================
    // 9. GUIDE — helper panel (하고 싶은 일 · 용어 · 단축키), "press here" highlight, follow-along tour
    //    Loaded last. Only *reads* app state (viewCam, stageState, currentSlideIdx) to see if a tour step
    //    was done; every change on stage is the user's own action (so Ctrl+Z still works).
    //    All text here is fixed copy — nothing the user typed is put into markup.
    // ============================================================================
    (function () {
      const TOUR_DONE_KEY = 'tooFarStage_tourDone_v1';
      const FOLD_KEY = 'tooFarStage_folds_v1';
      const mobile = () => typeof isMobileLayout === 'function' && isMobileLayout();
      const $ = (sel) => document.querySelector(sel);
      const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

      function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
      }
      function isShown(n) {
        return !!(n && n.isConnected && n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden');
      }
      // target: CSS selector(s) separated by '|' (first visible wins) or a function returning an element
      function resolve(target) {
        if (!target) return null;
        if (typeof target === 'function') { try { return target(); } catch (e) { return null; } }
        const list = target.split('|').map(s => document.querySelector(s.trim())).filter(Boolean);
        return list.find(isShown) || list[0] || null;
      }
      const closestBox = (sel) => () => { const n = document.querySelector(sel); return n ? (n.closest('.rounded-xl, .rounded-2xl') || n) : null; };
      const pawnEl = () => document.querySelector('.draggable-actor[data-actor="pawnA"]') || document.querySelector('.draggable-actor[data-actor^="pawn"], .draggable-actor[data-actor^="xp-"]');

      // ---- open the place a target lives in (tab, light sub-tab, drawer, phone sheet, folded panel) ----
      function prepare(item) {
        if (typeof isClean !== 'undefined' && isClean && typeof toggleCleanMode === 'function') toggleCleanMode();
        if (item.tab && typeof switchTab === 'function') switchTab(item.tab);
        if (item.sub && typeof switchLightSubTab === 'function') switchLightSubTab(item.sub);
        const inDeck = !!item.tab;
        if (inDeck && !mobile() && typeof isDrawerOpen !== 'undefined' && !isDrawerOpen && typeof toggleRightDrawer === 'function') toggleRightDrawer();
        if (mobile() && typeof setMobileSheet === 'function') setMobileSheet(inDeck ? (item.sheet || 'half') : 'peek');
        if (item.minimap && mobile()) document.body.classList.add('m-minimap');
      }
      // bring the target into its scroll box (tab panel, phone top bar) — set scroll directly, not scrollIntoView,
      // so it also works while the phone sheet is still growing
      function reveal(node) {
        const fold = node && node.closest('[data-fold].is-folded');
        if (fold) setFolded(fold, false);
        for (let p = node && node.parentElement; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          const r = node.getBoundingClientRect(), pr = p.getBoundingClientRect();
          if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
            p.scrollTop += (r.top - pr.top) - Math.max(8, (p.clientHeight - r.height) / 3);
          }
          if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) {
            p.scrollLeft += (r.left - pr.left) - Math.max(8, (p.clientWidth - r.width) / 2);
          }
        }
      }

      // ---- spotlight ring + bubble ----
      let spot = null, bubble = null, trackTimer = null, trackTarget = null;
      function place() {
        const t = typeof trackTarget === 'function' ? trackTarget() : trackTarget;
        if (!spot) return;
        if (!isShown(t)) { spot.style.display = 'none'; return; }
        const r = t.getBoundingClientRect();
        spot.style.display = 'block';
        Object.assign(spot.style, { left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
        if (bubble && !mobile()) placeBubble(r);
      }
      function placeBubble(r) {
        const bw = bubble.offsetWidth, bh = bubble.offsetHeight, vw = innerWidth, vh = innerHeight, gap = 14;
        let left = r.left + r.width / 2 - bw / 2, top = r.bottom + gap;
        if (top + bh > vh - 8) top = r.top - bh - gap;                       // no room below → above
        if (top < 8) { top = Math.min(vh - bh - 8, Math.max(8, r.top)); left = r.right + gap; if (left + bw > vw - 8) left = r.left - bw - gap; }
        bubble.style.left = `${Math.max(8, Math.min(vw - bw - 8, left))}px`;
        bubble.style.top = `${Math.max(8, Math.min(vh - bh - 8, top))}px`;
      }
      function showSpot(target, { dim = false } = {}) {
        if (!spot) { spot = el('div'); spot.id = 'guide-spot'; document.body.appendChild(spot); }
        spot.className = dim ? 'dim' : 'pulse';
        trackTarget = target;
        clearInterval(trackTimer);
        trackTimer = setInterval(place, 250);
        place();
      }
      function clearSpot() {
        clearInterval(trackTimer); trackTimer = null; trackTarget = null;
        spot?.remove(); spot = null;
        bubble?.remove(); bubble = null;
      }
      // parts: { step, title, text, status, actions: [{ label, onClick, quiet, primary }] }
      function showBubble(parts) {
        bubble?.remove();
        bubble = el('div', 'paper-card');
        bubble.id = 'guide-bubble';
        bubble.setAttribute('role', 'dialog');
        bubble.setAttribute('aria-live', 'polite');
        if (parts.step) bubble.appendChild(el('div', 'guide-step', parts.step));
        bubble.appendChild(el('div', 'guide-bubble-title', parts.title));
        if (parts.text) bubble.appendChild(el('div', 'guide-bubble-text', parts.text));
        const row = el('div', 'guide-bubble-row');
        row.appendChild(parts.status ? el('span', parts.statusDone ? 'guide-done' : 'guide-wait', parts.status) : el('span'));
        const btns = el('div');
        btns.style.display = 'flex'; btns.style.gap = '8px'; btns.style.alignItems = 'center';
        (parts.actions || []).forEach(a => {
          const b = el('button', a.quiet ? 'guide-quiet' : `paper-btn px-3 py-1 rounded-xl text-[12px] font-black ${a.primary ? 'btn-primary' : ''}`, a.label);
          b.type = 'button';
          b.addEventListener('click', a.onClick);
          btns.appendChild(b);
        });
        row.appendChild(btns);
        bubble.appendChild(row);
        document.body.appendChild(bubble);
        if (!mobile()) { bubble.style.left = `${(innerWidth - bubble.offsetWidth) / 2}px`; bubble.style.top = `${innerHeight / 3}px`; }
        place();
        return bubble;
      }

      // ---- "press here" hint from the helper ----
      let hintOn = false;
      function endHint() {
        if (!hintOn) return;
        hintOn = false;
        document.removeEventListener('pointerdown', hintOutside, true);
        clearSpot();
      }
      function hintOutside(e) { if (bubble && !bubble.contains(e.target)) setTimeout(endHint, 0); }
      function pointTo(item) {
        closeGuideHelper(false);
        endTour(false);
        prepare(item);
        setTimeout(() => {
          const t = resolve(item.target);
          if (t) reveal(t);
          hintOn = true;
          showSpot(() => resolve(item.target));
          const text = (mobile() && item.tipMobile) || item.tip;
          showBubble({ title: item.title, text: t ? text : `${text} (지금 화면에서는 이 버튼이 보이지 않아요.)`, actions: [{ label: '알겠어요', onClick: endHint, primary: true }] });
          setTimeout(() => document.addEventListener('pointerdown', hintOutside, true), 300);
        }, mobile() ? 260 : 60);
      }

      // ---- what the helper knows ----
      const TASKS = [
        ['무대 보기', [
          { title: '무대를 돌려 보고 싶어요', target: '#stage-frame-box', k: '회전 시점 카메라 확대 줌',
            tip: '빈 바닥을 잡고 끌면 돌아가요. 휠로 확대, 오른쪽 버튼으로 끌면 화면이 움직여요. 0 키를 누르면 처음 시점으로.',
            tipMobile: '빈 무대를 한 손가락으로 밀면 돌아가요. 두 손가락으로 벌리면 확대, 같이 움직이면 화면이 움직여요.' },
          { title: '정해진 방향에서 보고 싶어요', target: '[data-guide="view-group"]', k: '정면 뒷무대 측면 객석',
            tip: '정면(V)·뒷무대(R)·측면(T)으로 바로 바꿔요. 말A·말B(Q·E)는 그 인물을 가까이 보여 줘요.' },
          { title: '위에서 본 배치도를 보고 싶어요', target: '#ui-minimap', minimap: true, k: '평면도 미니맵 위에서',
            tip: '왼쪽 위 평면도에서 인물과 조명 위치를 위에서 내려다볼 수 있어요.',
            tipMobile: '위쪽 [평면도] 버튼을 누르면 위에서 본 배치도가 열려요.' },
        ]],
        ['인물', [
          { title: '인물을 옮기고 싶어요', target: pawnEl, k: '나무말 이동 드래그 배우',
            tip: '말을 잡고 끌면 옮겨져요. 고른 뒤에는 방향키로 조금씩, Tab으로 다음 인물을 골라요.' },
          { title: '내 사진으로 나무말을 만들고 싶어요', tab: 'pawns', target: 'button[onclick*="file-pawn-asset-a"]', k: '사진 그림 이미지 업로드 외형',
            tip: '이 버튼으로 사진을 고르면 배경을 지우고 나무말 그림으로 써요.' },
          { title: '표정을 바꾸고 싶어요', tab: 'pawns', target: '#emo-grid-a', k: '얼굴 감정 표정',
            tip: '원하는 표정을 누르세요. 무대에서 인물을 고른 뒤 ; 와 \' 키로도 넘길 수 있어요.' },
          { title: '몸 방향을 돌리고 싶어요', tab: 'pawns', target: () => document.querySelector('[id^="btn-facing-"]')?.parentElement, k: '방향 회전 돌리기 몸',
            tip: '45°씩 돌려요. 무대에서 인물을 고른 뒤 , 와 . 키로도 돌릴 수 있어요. / 키는 정면.' },
          { title: '인물을 더 추가하고 싶어요', tab: 'pawns', target: 'button[onclick="addExtraPawn()"]', k: '배우 추가 인물 더',
            tip: '말 A·B 말고도 인물을 더 세울 수 있어요.' },
        ]],
        ['조명', [
          { title: '조명을 켜고 끄고 싶어요', tab: 'lights', sub: 'manager', target: '#fixture-chips-list', k: '켜기 끄기 채널 조명 목록',
            tip: '목록에서 조명을 고르고 켜기 스위치를 누르세요. 고른 조명은 L 키로도 켜고 꺼요.' },
          { title: '새 조명을 달고 싶어요', tab: 'lights', sub: 'manager', target: 'button[onclick="addNewFixture()"]', k: '추가 새 조명 채널',
            tip: '새 조명이 생겨요. N 키로도 바로 추가돼요.' },
          { title: '조명 색·밝기를 바꾸고 싶어요', tab: 'lights', sub: 'inspector', target: closestBox('#slider-fix-intensity'), k: '색 컬러 젤 밝기 디머',
            tip: '색 칩을 누르고 밝기 막대를 움직이세요. 고른 조명은 Ctrl+↑↓로도 밝기가 바뀌어요.' },
          { title: '빛이 비추는 곳을 옮기고 싶어요', tab: 'lights', sub: 'manager', target: '#stage-frame-box', k: '조준 포커스 비추는 위치',
            tip: '조명 목록에서 조명을 고르면 무대 바닥에 조준점이 보여요. 그 점을 끌면 빛이 따라가요.' },
          { title: '무대를 어둡게(암전) 하고 싶어요', target: '#btn-blackout-top', k: '어둡게 암전 블랙아웃 밝게',
            tip: '누르면 무대가 어두워져 조명만 보여요. 다시 누르면 밝아져요. B 키도 같아요.' },
          { title: '모든 조명을 끄고 싶어요', tab: 'lights', sub: 'manager', target: 'button[onclick="blackoutAllFixtures()"]', k: '전부 끄기 모두 끄기',
            tip: '켜진 조명을 한 번에 꺼요. Shift+B도 같아요.' },
          { title: '빛 모양·무늬·움직임을 넣고 싶어요', tab: 'lights', sub: 'inspector', target: '[data-fold="fx"]', k: '셔터 고보 무늬 프리즘 효과 FX 깜빡',
            tip: '선택한 조명 화면 아래쪽 "자세히" 칸들을 펼치면 셔터·고보·움직이는 효과를 고를 수 있어요.' },
          { title: '조명 배치도를 인쇄하고 싶어요', tab: 'lights', sub: 'advanced', target: 'button[onclick="openMagicSheetModal()"]', k: '매직시트 인쇄 플롯 배치도 PDF',
            tip: '매직시트(조명 목록표)를 열어 인쇄하거나 PDF로 저장해요.' },
        ]],
        ['무대·소품', [
          { title: '무대 크기를 바꾸고 싶어요', tab: 'props', target: () => document.getElementById('sz-tab-10.8x6.6')?.parentElement, k: '크기 소극장 대극장 규격',
            tip: '소극장·중극장·대극장 중에서 고르세요.' },
          { title: '배경막·바닥·소품을 바꾸고 싶어요', tab: 'props', target: '#decor-panel', k: '배경 바닥 소품 세트 가구',
            tip: '배경막과 바닥 무늬를 고르고, 소품을 올려 무대에 세워요.' },
        ]],
        ['장표·저장', [
          { title: '다음 장면(장표)으로 넘기고 싶어요', target: '#footer-slim-bar button[onclick="stepSlide(1)"]|#footer-script-row button[onclick="stepSlide(1)"]', k: '다음 이전 넘기기 장면 슬라이드',
            tip: '아래 장표 바의 [다음]을 누르세요. ] 와 [ 키, PageDown·PageUp도 돼요.' },
          { title: '장표를 추가·복제하고 싶어요', tab: 'slides', target: 'button[onclick="addNewSlide()"]', k: '새 장표 추가 복제 슬라이드',
            tip: '[새 장표]로 빈 장면을, [복제]로 지금 장면을 그대로 하나 더 만들어요. Ctrl+D도 복제예요.' },
          { title: '대사·메모를 쓰고 싶어요', tab: 'slides', target: '#input-script', k: '대사 지문 메모 대본 형광펜',
            tip: '여기에 쓴 대사가 아래 장표 바에 크게 보여요. *별표*로 감싼 말은 형광펜이 칠해져요.' },
          { title: '저장은 어떻게 하나요?', tab: 'slides', target: 'button[onclick="saveProjectToFolder()"]|button[onclick="exportCueSheetJSON()"]', k: '저장 불러오기 백업 파일 json 프로젝트',
            tip: '바꾸는 즉시 자동 저장돼요. PC 실행기로 열었다면 projects 폴더에, 폰은 이 기기 안에 저장돼요. 파일로 백업하려면 [파일로 저장].' },
          { title: '사진(PNG)으로 뽑고 싶어요', target: '#cap-btn-shot', k: '사진 PNG 촬영 캡처 출력 이미지',
            tip: '[컷 찍기]는 지금 장면을, [전체]는 모든 장표를 PNG로 저장해요. P / Shift+P 키도 돼요.' },
          { title: '발표할 때 도구를 숨기고 싶어요', target: '#cap-btn-clean', k: '클린뷰 발표 숨기기 전체화면',
            tip: '편집 도구가 사라지고 무대만 보여요. H 키로 켜고 끄고, F 키는 전체 화면이에요.' },
          { title: '방금 한 걸 되돌리고 싶어요', target: '#btn-top-undo', k: '되돌리기 취소 실행취소 undo',
            tip: 'Ctrl+Z로 되돌리고 Ctrl+Y로 다시 해요. 무대 위 변경은 모두 되돌릴 수 있어요.' },
        ]],
      ];
      const TERMS = [
        ['암전', '무대를 어둡게 하는 것. 이 앱에서는 주변 밝기를 낮춰 조명 빛만 보이게 해요.'],
        ['바텐 (Batten)', '무대 위에 가로로 걸린 쇠 파이프. 조명을 여기에 매달아요. B1(앞)~B6(뒤).'],
        ['사이드 붐 (Boom)', '무대 양옆에 세운 기둥. 옆에서 비추는 조명을 달아요.'],
        ['FOH', '객석 쪽 천장(Front Of House). 배우 얼굴을 정면에서 비추는 조명 자리.'],
        ['에어리어 (Area)', '무대를 칸으로 나눈 구역. 칸마다 조명을 나눠 맞춰요(3×3, 4×3).'],
        ['키·필·백 라이트', '주 조명(키), 그림자를 옅게 하는 보조(필), 뒤에서 윤곽을 살리는 조명(백).'],
        ['호리존트 (Cyc)', '무대 맨 뒤의 큰 배경막. 색 조명을 받아 하늘·노을을 만들어요.'],
        ['연무 (Haze)', '공기 중에 옅은 안개를 뿌려 빛줄기가 보이게 하는 것.'],
        ['파캔 (PAR)', '넓고 강하게 퍼지는 기본 조명. 빛 모양이 타원이라 돌려서 맞춰요.'],
        ['엘립소이드 (ERS)', '가장자리가 선명한 조명. 셔터로 빛 모양을 자를 수 있어요.'],
        ['프레넬 (Fresnel)', '가장자리가 부드럽게 퍼지는 조명. 반도어(날개)로 빛을 가려요.'],
        ['셔터 · 반도어', '조명 앞의 날개. 빛이 원하지 않는 곳에 닿지 않게 잘라요.'],
        ['고보 (Gobo)', '조명 앞에 끼우는 무늬판. 나뭇잎·창문 같은 그림자를 바닥에 비춰요.'],
        ['무빙 라이트', '스스로 방향·색·무늬를 바꾸는 조명. 회전·스윕 효과를 쓸 수 있어요.'],
        ['팔로우 스팟', '사람이 직접 움직이며 배우를 따라가는 동그란 조명.'],
        ['실물 조명 (Practical)', '무대 안에 소품으로 놓인 진짜 조명. 스탠드·랜턴·네온 등.'],
        ['채널 · 그룹', '조명 하나하나에 붙인 번호(채널)와, 여러 조명을 묶은 것(그룹).'],
        ['서브마스터', '여러 조명 상태를 기억해 두고 슬라이더 하나로 한꺼번에 올리고 내리는 것.'],
        ['큐 · 페이드', '장면이 바뀌는 순간(큐)과, 그때 빛이 천천히 바뀌는 시간(페이드).'],
        ['매직시트', '조명 번호·위치·색을 한 장에 정리한 표. 인쇄해서 조명 콘솔 옆에 둬요.'],
        ['조도 (Lux)', '바닥이 얼마나 밝은지 나타내는 값. 히트맵에서 너무 어둡거나 밝은 곳을 찾아요.'],
        ['색온도 (K)', '빛의 따뜻함·차가움. 숫자가 낮을수록 주황, 높을수록 파랑.'],
        ['업 · 다운스테이지', '무대 안쪽(객석에서 먼 쪽)이 업, 객석 쪽이 다운.'],
        ['프로시니엄', '무대 앞을 액자처럼 두른 틀. 객석에서 보이는 무대 입구.'],
      ];
      const KEYS = [
        ['무대 보기', [['V · R · T', '정면 · 뒷무대 · 측면'], ['Q · E', '말A · 말B 가까이'], ['+ · − · 0', '확대 · 축소 · 처음 시점'], ['Space + 끌기', '화면 이동'], ['F', '전체 화면'], ['H', '클린뷰(도구 숨기기)']]],
        ['인물', [['Tab · Shift+Tab', '다음 · 이전 인물 고르기'], ['방향키', '고른 인물 조금씩 옮기기'], ['; · \'', '이전 · 다음 표정'], ['`', '기본 표정'], [', · .', '몸 방향 −45° · +45°'], ['/', '몸 정면'], ['A', '앉기 · 서기'], ['G', '0.25m 격자 맞춤']]],
        ['조명', [['J · K', '이전 · 다음 조명'], ['L', '켜기 · 끄기'], ['Ctrl+↑ · ↓', '밝기 10% (Shift: 1%)'], ['Ctrl+← · →', '빛 크기'], ['S · M', '솔로 · 음소거'], ['X', '효과 바꾸기'], ['N · D', '새 조명 · 복제 (Shift+D 좌우 대칭)'], ['B · Shift+B', '암전 · 모든 조명 끄기'], ['I', '반전']]],
        ['장표 · 파일', [['] · [', '다음 · 이전 장표'], ['Home · End', '첫 · 마지막 장표'], ['1 ~ 9', '그 번호 장표로'], ['Ctrl+D', '장표 복제'], ['Ctrl+Z · Ctrl+Y', '되돌리기 · 다시 하기'], ['Ctrl+C · X · V', '복사 · 잘라내기 · 붙여넣기'], ['Delete', '고른 인물·소품 지우기'], ['Ctrl+S · Ctrl+O', '저장 · 열기 (PC 실행기)'], ['P · Shift+P', '컷 찍기 · 전체 출력'], ['? · F1', '도우미 열기']]],
      ];

      // ---- helper panel ----
      let panel = null, backdrop = null, view = 'tasks', lastFocus = null;
      function buildPanel() {
        backdrop = el('div'); backdrop.id = 'guide-backdrop'; backdrop.hidden = true;
        backdrop.addEventListener('click', () => closeGuideHelper());
        panel = el('div', 'paper-card'); panel.id = 'guide-panel'; panel.hidden = true;
        panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', '도우미');
        const head = el('div', 'guide-head');
        head.appendChild(el('span', 'guide-title', '도우미'));
        const close = el('button', 'paper-btn px-3 py-1 rounded-xl text-[12px] font-black', '닫기');
        close.type = 'button'; close.addEventListener('click', () => closeGuideHelper());
        head.appendChild(close);
        const top = el('div'); top.style.cssText = 'padding:10px 12px 0;display:grid;gap:8px;';
        const search = el('input', 'guide-search'); search.type = 'search'; search.id = 'guide-search';
        search.placeholder = '무엇이든 찾기: 그림자, 셔터, 저장…'; search.setAttribute('aria-label', '도우미에서 찾기');
        search.addEventListener('input', renderBody);
        const tabs = el('div', 'guide-tabs'); tabs.setAttribute('role', 'tablist');
        [['tasks', '하고 싶은 일'], ['terms', '용어'], ['keys', '단축키']].forEach(([id, label]) => {
          const b = el('button', 'guide-tab', label); b.type = 'button'; b.dataset.view = id; b.setAttribute('role', 'tab');
          b.addEventListener('click', () => { view = id; search.value = ''; renderBody(); });
          tabs.appendChild(b);
        });
        top.append(search, tabs);
        const body = el('div', 'guide-body'); body.id = 'guide-body';
        const foot = el('div', 'guide-foot');
        const replay = el('button', 'paper-btn w-full py-2 rounded-xl text-[13px] font-black btn-primary', '따라 하기 투어 다시 보기');
        replay.type = 'button'; replay.addEventListener('click', () => { closeGuideHelper(false); startGuideTour(); });
        foot.appendChild(replay);
        panel.append(head, top, body, foot);
        document.body.append(backdrop, panel);
      }
      function taskButton(item) {
        const b = el('button', 'guide-item', item.title); b.type = 'button';
        b.addEventListener('click', () => pointTo(item));
        return b;
      }
      function renderBody() {
        const body = $('#guide-body'); if (!body) return;
        const q = ($('#guide-search')?.value || '').trim().toLowerCase();
        document.querySelectorAll('.guide-tab').forEach(t => t.setAttribute('aria-selected', String(!q && t.dataset.view === view)));
        body.replaceChildren();
        const has = (...parts) => parts.join(' ').toLowerCase().includes(q);
        const showTasks = !q ? view === 'tasks' : true, showTerms = !q ? view === 'terms' : true, showKeys = !q ? view === 'keys' : true;
        let n = 0;
        if (showTasks) TASKS.forEach(([group, items]) => {
          const hits = items.filter(it => !q || has(it.title, it.tip, it.k || '', group));
          if (!hits.length) return;
          body.appendChild(el('div', 'guide-group', q ? `하고 싶은 일 · ${group}` : group));
          hits.forEach(it => { body.appendChild(taskButton(it)); n++; });
        });
        if (showTerms) {
          const hits = TERMS.filter(([t, d]) => !q || has(t, d));
          if (hits.length && q) body.appendChild(el('div', 'guide-group', '용어'));
          hits.forEach(([t, d]) => { const row = el('div', 'guide-term'); row.append(el('b', null, t), el('span', null, d)); body.appendChild(row); n++; });
        }
        if (showKeys) KEYS.forEach(([group, rows]) => {
          const hits = rows.filter(([k, d]) => !q || has(k, d, group));
          if (!hits.length) return;
          body.appendChild(el('div', 'guide-group', q ? `단축키 · ${group}` : group));
          const table = el('table', 'guide-keys');
          hits.forEach(([k, d]) => { const tr = el('tr'); tr.append(el('td', null, k), el('td', null, d)); table.appendChild(tr); n++; });
          body.appendChild(table);
        });
        if (!n) body.appendChild(el('div', 'guide-empty', '찾는 내용이 없어요. 다른 말로 찾아보세요. (예: 어둡게, 사진, 표정)'));
      }
      function openGuideHelper() {
        endHint(); endTour(false);
        if (!panel) buildPanel();
        lastFocus = document.activeElement;
        backdrop.hidden = false; panel.hidden = false;
        renderBody();
        setTimeout(() => $('#guide-search')?.focus(), 30);
      }
      function closeGuideHelper(restoreFocus = true) {
        if (!panel || panel.hidden) return;
        panel.hidden = true; backdrop.hidden = true;
        if (restoreFocus && lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
      }
      const panelOpen = () => !!(panel && !panel.hidden);

      // ---- follow-along tour ----
      const posKey = () => JSON.stringify([stageState.ax, stageState.az, stageState.bx, stageState.bz, (stageState.extraPawns || []).map(p => [p.x, p.z])]);
      const nextBtn = () => resolve('#footer-slim-bar button[onclick="stepSlide(1)"]|#footer-script-row button[onclick="stepSlide(1)"]');
      const prevBtn = () => resolve('#footer-slim-bar button[onclick="stepSlide(-1)"]|#footer-script-row button[onclick="stepSlide(-1)"]');
      const TOUR = [
        { title: '무대 둘러보기', target: '#stage-frame-box',
          text: '빈 바닥을 마우스로 잡고 좌우로 끌어 보세요. 무대가 빙 돌아가요.',
          textMobile: '빈 무대를 한 손가락으로 좌우로 밀어 보세요. 두 손가락으로는 확대돼요.',
          snap: () => [viewCam.yaw, viewCam.pitch],
          check: (b) => Math.abs(viewCam.yaw - b[0]) > 8 || Math.abs(viewCam.pitch - b[1]) > 4,
          done: '잘했어요. 0 키(폰은 [정면])로 처음 시점에 돌아와요.' },
        { title: '인물 옮기기', target: pawnEl,
          text: '나무말을 잡고 끌어 보세요. 놓은 자리에 서요.',
          snap: posKey, check: (b) => posKey() !== b,
          done: '옮겨졌어요. 잘못 옮겼다면 Ctrl+Z로 되돌릴 수 있어요.' },
        { title: '암전해 보기', target: '#btn-blackout-top',
          text: '[암전]을 눌러 보세요. 무대가 어두워지고 조명 빛만 보여요.',
          snap: () => stageState.ambient, check: (b) => stageState.ambient !== b,
          done: '이게 조명만 본 무대예요. 한 번 더 누르면 다시 밝아져요.' },
        { title: '다음 장면으로', target: () => (currentSlideIdx >= slides.length - 1 ? prevBtn() : nextBtn()),
          text: '아래 장표 바에서 [다음]을 눌러 보세요. 장면마다 무대·조명·대사가 따로 저장돼요.',
          snap: () => currentSlideIdx, check: (b) => currentSlideIdx !== b,
          done: '장면이 넘어갔어요. ] · [ 키로도 넘길 수 있어요.' },
        { title: '저장과 촬영', target: '#ui-capture-toolbar', info: true,
          text: '바꾸는 즉시 자동 저장돼요. 장면을 사진으로 남기려면 [컷 찍기], 모든 장표는 [전체].' },
        { title: '막히면 도우미', target: '#btn-help-top', info: true, last: true,
          text: '[? 도우미]나 ? 키를 누르면 "하고 싶은 일"을 고를 수 있어요. 고르면 누를 버튼을 이렇게 짚어 줘요.' },
      ];
      let tour = null;   // { i, base, timer, passed }
      function endTour(markDone = true) {
        if (!tour) return;
        clearInterval(tour.timer);
        tour = null;
        clearSpot();
        if (markDone) lsSet(TOUR_DONE_KEY, '1');
      }
      function showTourStep(i) {
        const s = TOUR[i];
        if (!s) { endTour(true); showToast('투어를 마쳤어요. 언제든 [? 도우미]에서 다시 볼 수 있어요.'); return; }
        clearInterval(tour.timer);
        tour.i = i; tour.passed = false;
        prepare({});
        const t = resolve(s.target);
        if (t) reveal(t);
        tour.base = s.snap ? s.snap() : null;
        showSpot(() => resolve(s.target), { dim: true });
        const step = `${i + 1} / ${TOUR.length}`;
        const skip = { label: '투어 그만 보기', quiet: true, onClick: () => endTour(true) };
        if (s.info) {
          showBubble({ step, title: s.title, text: s.text, actions: [skip, { label: s.last ? '마치기' : '다음', primary: true, onClick: () => showTourStep(i + 1) }] });
          return;
        }
        const draw = (done) => showBubble({
          step, title: s.title, text: done ? s.done : ((mobile() && s.textMobile) || s.text),
          status: done ? '✓ 됐어요' : '직접 해 보세요', statusDone: done,
          actions: done ? [skip] : [skip, { label: '이 단계 넘기기', quiet: true, onClick: () => showTourStep(i + 1) }],
        });
        draw(false);
        tour.timer = setInterval(() => {
          if (!tour || tour.passed) return;
          let ok = false;
          try { ok = s.check(tour.base); } catch (e) { ok = false; }
          if (!ok) return;
          tour.passed = true;
          draw(true);
          setTimeout(() => { if (tour && tour.i === i) showTourStep(i + 1); }, 1800);
        }, 300);
      }
      function startGuideTour() {
        endHint(); closeGuideHelper(false); endTour(false);
        tour = { i: 0 };
        showTourStep(0);
      }

      // ---- folded "자세히" panels ----
      let foldState = {};
      try { foldState = JSON.parse(lsGet(FOLD_KEY) || '{}') || {}; } catch (e) { foldState = {}; }
      function setFolded(box, folded) {
        box.classList.toggle('is-folded', folded);
        foldState[box.dataset.fold] = folded;
        lsSet(FOLD_KEY, JSON.stringify(foldState));
      }
      function initFolds() {
        document.querySelectorAll('[data-fold]').forEach(box => {
          box.classList.toggle('is-folded', foldState[box.dataset.fold] !== false);   // folded unless opened before
          const head = box.querySelector(':scope > [data-fold-head]');
          if (!head) return;
          head.setAttribute('role', 'button');
          head.tabIndex = 0;
          const toggle = (e) => {
            if (e.target.closest('button, input, select, label, a')) return;
            setFolded(box, !box.classList.contains('is-folded'));
          };
          head.addEventListener('click', toggle);
          head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
        });
      }

      // ---- keys: ? / F1 open the helper; Esc closes guide layers first; app shortcuts wait while the panel is open ----
      window.addEventListener('keydown', (e) => {
        const a = document.activeElement;
        const typing = a && (['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) || a.isContentEditable);
        if (e.key === 'Escape' && (panelOpen() || hintOn || tour)) {
          e.preventDefault(); e.stopImmediatePropagation();
          if (panelOpen()) closeGuideHelper(); else if (hintOn) endHint(); else endTour(true);
          return;
        }
        if (panelOpen()) {
          if (e.key !== 'Tab') e.stopImmediatePropagation();   // typing in the search box must not move the stage
          return;
        }
        if (!typing && (e.key === 'F1' || e.key === '?')) {
          e.preventDefault(); e.stopImmediatePropagation();
          openGuideHelper();
        }
      }, true);

      // ---- jargon tooltips: a tool-panel button or label naming a term (고보, 셔터, 프레넬 …) explains it on hover ----
      const TERM_KEYS = TERMS.map(([t, d]) => ({
        keys: t.split(/[()·,]/).map(x => x.trim()).filter(x => x.length >= 2),
        text: `${t}: ${d}`,
      }));
      function addTermTips(root) {
        root.querySelectorAll('button:not([title]), label:not([title])').forEach(b => {
          const txt = b.textContent || '';
          const hit = TERM_KEYS.find(t => t.keys.some(k => txt.includes(k)));
          if (hit) b.title = hit.text;
        });
      }
      function watchTermTips() {
        const deck = document.getElementById('ui-right-deck');
        if (!deck) return;
        addTermTips(deck);
        let pending = null;   // panels re-render often; label new buttons once things settle
        new MutationObserver(() => { clearTimeout(pending); pending = setTimeout(() => addTermTips(deck), 250); })
          .observe(deck, { childList: true, subtree: true });
      }

      window.openGuideHelper = openGuideHelper;
      window.closeGuideHelper = closeGuideHelper;
      window.startGuideTour = startGuideTour;

      window.addEventListener('load', () => {
        initFolds();
        watchTermTips();
        // first visit on this device → the tour, once the deck is on screen
        if (lsGet(TOUR_DONE_KEY) === '1') return;
        setTimeout(() => { if (!tour && !panelOpen() && typeof slides !== 'undefined' && slides.length) startGuideTour(); }, 1500);
      });
    })();
