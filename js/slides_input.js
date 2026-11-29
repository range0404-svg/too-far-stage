    // ============================================================================
    // 7. INTERACTIVE DRAG, CLICKABLE FLOOR ZONES, LUX PROBE & 360° ORBIT
    // ============================================================================
    let dragActorId = null;
    let dragFixtureIdx = null;
    let isOrbitingStage = false;
    let isPanningStage = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let suppressNextContextMenu = false;
    let downClientX = 0;
    let downClientY = 0;
    let downOnEmptyFloor = false;
    let spaceKeyHeld = false;
    let spacePanUsed = false;

    // SVG viewBox px per client px (pan follows the cursor 1:1 whatever the window size)
    function getSvgPxPerClientPx() {
      const rect = document.getElementById('stage-svg')?.getBoundingClientRect();
      return rect && rect.width ? 1600 / rect.width : 1.3;
    }

    function setSelectedActor(id, announce = false) {
      const next = id && isSelectableIdPresent(stageState, id) ? id : null;
      if (next) lastEditFocus = 'actor';   // Ctrl+C / X now follow the stage actor
      if (editorState.selectedActorId === next) return;
      editorState.selectedActorId = next;
      if (announce && next) showToast(`[${getSelectableActorLabel(stageState, next)}] 선택 · 방향키로 정밀 이동, Esc로 해제`);
      renderDioramaStage();
      if (typeof refreshNavHud === 'function') refreshNavHud();
    }

    // Auto-area lights follow actors (shared by mouse drag and keyboard nudge)
    function applyAutoTrackForActor(s, actorId) {
      if (!s.autoTrackActors || !(['pawnA', 'pawnB'].includes(actorId) || String(actorId).startsWith('xp-'))) return;
      const occupied = getActorOccupiedAreaCodes(s);
      const rig = ensureRigging(s);
      occupied.forEach(code => {
        const alreadyPatched = (s.lights || []).some(f => f.areaCode === code);
        if (!alreadyPatched) {
          const zDef = findAreaZoneByCode(code);
          if (zDef) {
            const startCh = (s.lights || []).length + 1;
            s.lights.push(...buildThreePointAreaFixtures(zDef, startCh, rig, s, true));
          }
        }
      });
      (s.lights || []).forEach(f => {
        if (f.areaCode) {
          f.on = occupied.has(f.areaCode);
          f.muted = false;
        }
      });
    }

    // ---- Camera / actor nudges (keyboard + HUD pad) -------------------------------------
    function afterCameraChange() {
      updateOrbitBadgeUI();
      renderDioramaStage();
      if (typeof refreshNavHud === 'function') refreshNavHud();
    }

    function nudgeCameraOrbit(dYaw, dPitch) {
      viewCam.yaw = ((viewCam.yaw + dYaw + 540) % 360) - 180;
      viewCam.pitch = Math.max(CAM_PITCH_MIN, Math.min(CAM_PITCH_MAX, viewCam.pitch + dPitch));
      afterCameraChange();
    }

    function nudgeCameraZoom(dZoom) {
      viewCam.zoom = Math.max(CAM_ZOOM_MIN, Math.min(CAM_ZOOM_MAX, Number((viewCam.zoom + dZoom).toFixed(3))));
      afterCameraChange();
    }

    function nudgeCameraPan(dx, dy) {
      setCamPan(editorState.camPanX + dx, editorState.camPanY + dy);
      afterCameraChange();
    }

    function resetCameraView() {
      resetCamPan();
      setCameraFrame('full', false);
      if (typeof refreshNavHud === 'function') refreshNavHud();
      showToast('⟳ 카메라 회전·팬·줌을 정면 기본 시점으로 되돌렸습니다.');
    }

    // Move the selected actor in *screen* directions (right = +1 sx, up = +1 sy) for the current yaw
    function nudgeSelectedActor(sx, sy, fine = false) {
      const s = stageState;
      const id = editorState.selectedActorId;
      if (!id || !isSelectableIdPresent(s, id)) { setSelectedActor(null); return; }
      const pos = getSelectableActorPos(s, id);
      if (!pos) return;
      const { halfD } = getStageHalfDims(s);
      const step = fine ? 0.03 : editorState.gridSnap ? GRID_SNAP_STEP : 0.15;
      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
      // screen right = (cosY, −sinY) in world (x, zMeters); screen up (away from audience) = (−sinY, −cosY)
      const dxM = step * (sx * cosY - sy * sinY);
      const dzM = step * (-sx * sinY - sy * cosY);
      let next = clampStagePos(pos.x + dxM, pos.z + dzM / halfD, s);
      if (editorState.gridSnap && !fine) next = snapStagePos(next.x, next.z, s);
      setSelectableActorPos(s, id, next.x, next.z);
      applyAutoTrackForActor(s, id);
      commitStageChanges();
      if (typeof refreshNavHud === 'function') refreshNavHud();
    }

    // HUD pad arrows: actor nudge when something is selected, camera orbit otherwise
    function navPadPress(dir) {
      const v = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[dir];
      if (!v) return;
      if (editorState.selectedActorId) nudgeSelectedActor(v[0], v[1]);
      else nudgeCameraOrbit(v[0] * 5, v[1] * 3.5);
    }

    function toggleGridSnap() {
      editorState.gridSnap = !editorState.gridSnap;
      playTriggerSound('click');
      renderDioramaStage();
      if (typeof refreshNavHud === 'function') refreshNavHud();
      showToast(editorState.gridSnap ? '0.25m 격자 자석 스냅 ON (방향키·드래그)' : '격자 스냅 OFF');
    }

    function toggleGhostTrail() {
      editorState.showGhostTrail = !editorState.showGhostTrail;
      playTriggerSound('click');
      renderDioramaStage();
      if (typeof refreshNavHud === 'function') refreshNavHud();
      showToast(editorState.showGhostTrail
        ? (currentSlideIdx >= 1 ? `직전 장표(#${currentSlideIdx}) 동선 잔상 표시` : '동선 잔상 ON · 첫 장표에는 직전 장표가 없습니다')
        : '동선 잔상 OFF');
    }

    // Tab: A → B → extra pawns → (none)
    function cycleSelectedActor() {
      const list = listSelectableActors(stageState);
      const cur = list.indexOf(editorState.selectedActorId);
      const next = cur === -1 ? list[0] : (cur + 1 < list.length ? list[cur + 1] : null);
      setSelectedActor(next);
      if (!next) showToast('선택 해제 · 방향키 = 카메라 시점 조종');
      else showToast(`[${getSelectableActorLabel(stageState, next)}] 선택 · 방향키로 이동`);
    }

    function clientToSvgCoords(clientX, clientY) {
      const svg = document.getElementById('stage-svg');
      const rect = svg.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * 1600,
        y: ((clientY - rect.top) / rect.height) * 900
      };
    }

    // Touch: two fingers = pinch zoom + pan (one finger keeps the mouse-left behaviour)
    const touchPoints = new Map();
    let pinchPrev = null;
    function getPinchMetrics() {
      const [p, q] = [...touchPoints.values()];
      return { dist: Math.hypot(p.x - q.x, p.y - q.y) || 1, mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2 };
    }

    function initStagePointerInteractions() {
      const svg = document.getElementById('stage-svg');
      if (!svg) return;

      svg.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') {
          touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchPoints.size >= 2) {
            // second finger: drop the one-finger drag / orbit and switch to pinch
            if (dragFixtureIdx !== null || dragActorId !== null) commitStageChanges();
            dragFixtureIdx = null;
            dragActorId = null;
            isOrbitingStage = false;
            isPanningStage = false;
            downOnEmptyFloor = false;
            pinchPrev = touchPoints.size === 2 ? getPinchMetrics() : null;
            return;
          }
        }
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        downClientX = e.clientX;
        downClientY = e.clientY;
        downOnEmptyFloor = false;

        // Pan gestures first: right drag, middle (wheel) drag, Space + left drag
        if (viewportDisplayMode !== 'plot2d' && (e.button === 1 || (e.button === 0 && spaceKeyHeld))) {
          e.preventDefault();
          isPanningStage = true;
          if (spaceKeyHeld) spacePanUsed = true;
          svg.classList.add('orbiting-stage');
          return;
        }

        const zoneEl = e.target.closest('.clickable-area-zone');
        if (zoneEl && e.button === 0) {
          e.stopPropagation();
          const zCode = zoneEl.getAttribute('data-zone-code');
          if (zCode) generateSingleAreaPlot(zCode);
          return;
        }

        const fixEl = e.target.closest('.draggable-fixture');
        if (fixEl && e.button === 0) {
          e.stopPropagation();
          dragFixtureIdx = parseInt(fixEl.getAttribute('data-fix-idx'), 10);
          openFixtureInspector(dragFixtureIdx);
          return;
        }

        const actorEl = e.target.closest('.draggable-actor');
        if (actorEl && e.button === 0) {
          e.stopPropagation();
          dragActorId = actorEl.getAttribute('data-actor');
          // Clicking / dragging an actor or prop makes it the arrow-key target
          if (isSelectableIdPresent(stageState, dragActorId)) setSelectedActor(dragActorId);
          return;
        }

        if (viewportDisplayMode === 'plot2d') return;

        if (e.button === 2 || e.shiftKey) {
          isPanningStage = true;
          suppressNextContextMenu = true;
          svg.classList.add('orbiting-stage');
        } else if (e.button === 0) {
          isOrbitingStage = true;
          downOnEmptyFloor = true;      // a click (no drag) on empty stage clears the selection
          svg.classList.add('orbiting-stage');
        }
      });

      // Right-click on the stage never opens the browser menu (right drag = pan)
      svg.addEventListener('contextmenu', (e) => e.preventDefault());
      // Middle-button autoscroll must not hijack the pan drag
      svg.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
      svg.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });

      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' && touchPoints.has(e.pointerId)) {
          touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchPoints.size >= 2) {
            if (pinchPrev && touchPoints.size === 2 && viewportDisplayMode !== 'plot2d') {
              const m = getPinchMetrics();
              const k = getSvgPxPerClientPx();
              viewCam.zoom = Math.max(CAM_ZOOM_MIN, Math.min(CAM_ZOOM_MAX, viewCam.zoom * (m.dist / pinchPrev.dist)));
              setCamPan(editorState.camPanX + (m.mx - pinchPrev.mx) * k, editorState.camPanY + (m.my - pinchPrev.my) * k);
              pinchPrev = m;
              afterCameraChange();
            }
            return;
          }
        }
        if (viewportDisplayMode === 'heatmap') {
          const svgPt = clientToSvgCoords(e.clientX, e.clientY);
          const stPt = screenToStage(svgPt.x, svgPt.y);
          const { halfD } = getStageHalfDims(stageState);
          const { lux, kelvin } = evaluateFloorPointLuxAndKelvin(stPt.x, stPt.z, stageState);
          const cEl = document.getElementById('lux-meter-coords');
          const vEl = document.getElementById('lux-meter-value');
          const kEl = document.getElementById('lux-meter-kelvin');
          const sEl = document.getElementById('lux-meter-status');
          if (cEl) cEl.textContent = `X: ${stPt.x.toFixed(1)}m, Z: ${(stPt.z * halfD).toFixed(1)}m`;
          if (vEl) vEl.textContent = `${lux} Lux`;
          if (kEl) kEl.textContent = `${kelvin}K`;
          if (sEl) {
            if (lux < 130) {
              sEl.textContent = '🔵 사각지대 (Dead Zone)';
              sEl.className = 'px-1.5 py-0.5 rounded bg-blue-500 text-white font-black text-[10px]';
            } else if (lux > 850) {
              sEl.textContent = '🔴 과노출 주의 (Hotspot)';
              sEl.className = 'px-1.5 py-0.5 rounded bg-rose-500 text-white font-black text-[10px]';
            } else {
              sEl.textContent = '✅ 적정 조도';
              sEl.className = 'px-1.5 py-0.5 rounded bg-emerald-500 text-stone-950 font-black text-[10px]';
            }
          }
        }

        if (dragFixtureIdx !== null) {
          const fix = stageState.lights[dragFixtureIdx];
          if (!fix) return;
          const rig = ensureRigging(stageState);
          const { halfD } = getStageHalfDims(stageState);
          const svgPt = clientToSvgCoords(e.clientX, e.clientY);

          let bestCode = 'B2-C';
          let bestDist = Infinity;

          rig.battenRows.forEach(row => {
            rig.battenCols.forEach(col => {
              const pt = project3D(col.x, row.y, row.z * halfD);
              const d = Math.hypot(svgPt.x - pt.screenX, svgPt.y - pt.screenY);
              if (d < bestDist) {
                bestDist = d;
                bestCode = `${row.key}-${col.key}`;
              }
            });
          });

          ['SL', 'SR'].forEach(sideKey => {
            const bx = getSideBoomX(sideKey, stageState);
            rig.sideWings.forEach(wObj => {
              rig.sideHeights.forEach(hObj => {
                const pt = project3D(bx, hObj.y, wObj.z * halfD);
                const d = Math.hypot(svgPt.x - pt.screenX, svgPt.y - pt.screenY);
                if (d < bestDist) {
                  bestDist = d;
                  bestCode = `${sideKey}${wObj.key}-${hObj.key}`;
                }
              });
            });
          });

          fix.coord = bestCode;
          fix.on = true;
          fix.muted = false;
          syncUIFromState();
          renderDioramaStage();
          return;
        }

        if (dragActorId) {
          const svgPt = clientToSvgCoords(e.clientX, e.clientY);
          let stPt = screenToStage(svgPt.x, svgPt.y);
          const s = stageState;
          // 0.25 m magnetic grid for actors / props (light focus points stay free)
          if (editorState.gridSnap && !dragActorId.startsWith('lightFocus-')) stPt = snapStagePos(stPt.x, stPt.z, s);

          if (dragActorId === 'pawnA') {
            s.ax = stPt.x;
            s.az = stPt.z;
            if (s.aSit && s.chairAOn) { s.chairAX = stPt.x; s.chairAZ = stPt.z - 0.02; }
          } else if (dragActorId === 'pawnB') {
            s.bx = stPt.x;
            s.bz = stPt.z;
            if (s.bSit && s.chairBOn) { s.chairBX = stPt.x; s.chairBZ = stPt.z - 0.02; }
          } else if (dragActorId.startsWith('xp-')) {
            const xp = findExtraPawn(s, dragActorId);
            if (xp) { xp.x = stPt.x; xp.z = stPt.z; }
          } else if (dragActorId.startsWith('cp-')) {
            setSelectableActorPos(s, dragActorId, stPt.x, stPt.z);
          }
          else if (dragActorId === 'table') { s.tableX = stPt.x; s.tableZ = stPt.z; }
          else if (dragActorId === 'chairA') { s.chairAX = stPt.x; s.chairAZ = stPt.z; if (s.aSit) { s.ax = stPt.x; s.az = stPt.z + 0.02; } }
          else if (dragActorId === 'chairB') { s.chairBX = stPt.x; s.chairBZ = stPt.z; if (s.bSit) { s.bx = stPt.x; s.bz = stPt.z + 0.02; } }
          else if (dragActorId === 'door') { s.doorX = stPt.x; s.doorZ = stPt.z; }
          else if (dragActorId === 'wall') { s.wallX = stPt.x; s.wallZ = stPt.z; }
          else if (dragActorId === 'practicalLamp') { s.lampX = stPt.x; s.lampZ = stPt.z; }
          else if (dragActorId === 'practicalLantern') { s.lanternX = stPt.x; s.lanternZ = stPt.z; }
          else if (dragActorId === 'practicalNeon') { s.neonX = stPt.x; }
          else if (dragActorId.startsWith('lightFocus-')) {
            const fIdx = parseInt(dragActorId.split('-')[1], 10);
            const fix = s.lights[fIdx];
            if (fix) { fix.focusX = stPt.x; fix.focusZ = stPt.z; }
          }

          // Real-Time Auto-Track Actors when dragging pawns (v11.0 Phase 1)
          applyAutoTrackForActor(s, dragActorId);

          renderDioramaStage();
          return;
        }

        if (isOrbitingStage) {
          const dx = e.clientX - lastClientX;
          const dy = e.clientY - lastClientY;
          lastClientX = e.clientX;
          lastClientY = e.clientY;
          viewCam.yaw = ((viewCam.yaw + dx * 0.45 + 540) % 360) - 180;
          viewCam.pitch = Math.max(4, Math.min(68, viewCam.pitch + dy * 0.25));
          updateOrbitBadgeUI();
          renderDioramaStage();
        } else if (isPanningStage) {
          const dx = e.clientX - lastClientX;
          const dy = e.clientY - lastClientY;
          lastClientX = e.clientX;
          lastClientY = e.clientY;
          const k = getSvgPxPerClientPx();
          setCamPan(editorState.camPanX + dx * k, editorState.camPanY + dy * k);
          afterCameraChange();
        }
      });

      const onPointerEnd = (e) => {
        if (e.pointerType === 'touch') {
          touchPoints.delete(e.pointerId);
          pinchPrev = touchPoints.size === 2 ? getPinchMetrics() : null;
        }
        if (dragFixtureIdx !== null || dragActorId !== null) {
          commitStageChanges();
        }
        // Plain click on empty stage floor (no orbit drag) → back to camera mode
        if (downOnEmptyFloor && Math.hypot(e.clientX - downClientX, e.clientY - downClientY) < 4 && editorState.selectedActorId) {
          setSelectedActor(null);
        }
        downOnEmptyFloor = false;
        dragFixtureIdx = null;
        dragActorId = null;
        isOrbitingStage = false;
        isPanningStage = false;
        svg.classList.remove('orbiting-stage');
      };
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);

      svg.addEventListener('wheel', (e) => {
        if (viewportDisplayMode === 'plot2d') return;
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.08 : 0.08;
        viewCam.zoom = Math.max(0.65, Math.min(2.1, viewCam.zoom + delta));
        updateOrbitBadgeUI();
        renderDioramaStage();
      }, { passive: false });
    }

    // ============================================================================
    // 8. DEFAULT 10 PEDAGOGICAL SLIDES, CUE FADE & JSON EXPORT
    // ============================================================================
    function getDefaultSlides() {
      const baseState = {
        stageWidth: DEFAULT_STAGE_W,
        stageDepth: DEFAULT_STAGE_D,
        areaGridMode: '4x3',
        areaScaleMult: 1.0,
        areaCustomSpread: null,
        autoTrackActors: false,
        ambient: 100,
        haze: 35,
        showBeamGuide: false,
        flatPawnMode: true,
        cycOn: false,
        cycTopColor: '#1e1b4b',
        cycBotColor: '#f43f5e',
        cycIntensity: 85,
        practicalLampOn: false, lampX: -2.2, lampZ: -0.15,
        practicalLanternOn: false, lanternX: -1.0, lanternZ: 0.30,
        practicalNeonOn: false, neonX: 0, neonColor: '#f43f5e',
        ax: -1.4, az: 0.25, aEmo: 'neutral', aInv: false, aHair: 'none', aCoat: '#e11d48', aGaze: 'right', aSit: false, riserA: 0,
        bx: 1.4, bz: 0.25, bEmo: 'neutral', bInv: false, bHair: 'none', bCoat: '#0284c7', bGaze: 'left', bSit: false, riserB: 0,
        cOn: false, cx: -2.8, cz: -0.35,
        dOn: false, dx: 2.8, dz: -0.35,
        // Custom look + face rig golden ratio (lab v2.4): assetId null, imgScale 1.0, overlayFace, hairMask,
        // toleranceFactor 1.00, monoline, face (6, -96) 95%, eyes 0.86, mouth 0.90, head turn 0.15,
        // stroke 2.6, carve rim 0.55, ink 0.88, mouth follow 0.60, sphere wrap 0.35
        ...getDefaultPawnAssetProps(),
        extraPawns: [],
        // Phase 7-2: watercolor backdrop + floor theme, sticker props
        backdrop: getDefaultBackdropState(),
        customProps: [],
        pawnFaceSchema: PAWN_FACE_SCHEMA,
        depthBlur: true,
        showGizmo: true,
        bgPreset: 'whiteCanvas',
        bgCustomUrl: null,
        doorOn: false, doorX: 0, doorZ: -0.68, doorOpen: 45,
        tableOn: false, tableX: 0, tableZ: 0.32,
        chairAOn: false, chairAX: -1.2, chairAZ: 0.22,
        chairBOn: false, chairBX: 1.8, chairBZ: 0.22,
        wallOn: false, wallX: 0, wallZ: 0.25,
        stageInvert: false
      };

      return [
        {
          id: 'slide-1',
          title: '중극장 4×3 무대 & 공간 거리',
          badge: '연출 메모 #1 · 10.8×6.6m 표준 무대',
          script: '"오토 에어리어(3×3/4×3)가 나오는 *10.8m × 6.6m 무대*에서 두 인물의 물리적 거리를 먼저 잡습니다."',
          highlight: 'yellow',
          fadeTime: 0,
          camFrame: 'full',
          state: {
            ...baseState,
            lights: [
              { id: 'L1', name: 'Ch.1 좌사선 키', groupId: 'G1', coord: 'FOH1-L2', on: true, muted: false, type: 'fresnel', target: 'A', spread: 2.4, color: '#fde68a', gelLabel: 'R02 앰버 (3200K)', intensity: 95 }
            ]
          }
        },
        {
          id: 'slide-2',
          title: '키+필+백 3점 조명 겹침',
          badge: '연출 메모 #2 · 3점 입체 조명',
          script: '"*웜 키(R02)*에 *쿨 보조광(L201)*과 *크림슨 역광(R26)*을 겹쳐 입체감을 만듭니다."',
          highlight: 'yellow',
          fadeTime: 1.5,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 14,
            showBeamGuide: true,
            showGizmo: false,
            ax: -1.6, az: 0.35,
            bx: 0.95, bz: 0.15,
            lights: [
              { id: 'L1', name: 'Ch.1 웜 키', groupId: 'G1', coord: 'FOH1-L1', on: true, muted: false, type: 'fresnel', target: 'B', spread: 2.3, color: '#fde68a', gelLabel: 'R02 앰버 (3200K)', intensity: 95 },
              { id: 'L2', name: 'Ch.2 쿨 필', groupId: 'G2', coord: 'FOH1-R2', on: true, muted: false, type: 'fresnel', target: 'B', spread: 2.5, color: '#bae6fd', gelLabel: 'L201 풀CTB (7500K)', intensity: 68 },
              { id: 'L3', name: 'Ch.3 크림슨 역광', groupId: 'G3', coord: 'B4-R1', on: true, muted: false, type: 'ellipsoidal', target: 'B', spread: 1.9, color: '#fb7185', gelLabel: 'R26 라이트레드', intensity: 95 }
            ]
          }
        },
        {
          id: 'slide-3',
          title: '호리존트(뒷막) 라이트 분리',
          badge: '연출 메모 #3 · 배경과 인물의 분리',
          script: '"*호리존트 전용 라이트*만 뒷막에 쏘면, 인물은 어두운 실루엣으로 고립됩니다."',
          highlight: 'crimson',
          fadeTime: 1.5,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 12,
            cycOn: true,
            cycIntensity: 92,
            showGizmo: false,
            ax: -1.0, az: 0.28,
            bx: 1.2, bz: 0.12, bGaze: 'front', bBodyFacing: 180,   // B turns its back to the audience
            lights: [
              { id: 'L1', name: 'Ch.1 역광 림', groupId: 'G3', coord: 'B4-L1', on: true, muted: false, type: 'ellipsoidal', target: 'A', spread: 1.8, color: '#fb7185', gelLabel: 'R26 라이트레드', intensity: 85 }
            ]
          }
        },
        {
          id: 'slide-4',
          title: '엘립 4날 셔터 커팅 (복도컷)',
          badge: '연출 메모 #4 · 빛 칼같이 자르기',
          script: '"엘립소이드의 *좌·우 셔터 날*을 닫아 빛을 좁은 복도처럼 자르면, 한 걸음만 벗어나도 어둠입니다."',
          highlight: 'yellow',
          fadeTime: 0,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 10,
            showBeamGuide: true,
            showGizmo: false,
            ax: -0.4, az: 0.22, aGaze: 'front',
            bx: 2.0, bz: 0.15,
            lights: [
              { id: 'L1', name: 'Ch.1 엘립 셔터컷', groupId: 'G1', coord: 'B2-C', on: true, muted: false, type: 'ellipsoidal', target: 'A', spread: 2.4, color: '#fde68a', gelLabel: 'R02 앰버 (3200K)', intensity: 100, shutter: { top: 12, bottom: 0, left: 32, right: 32 } }
            ]
          }
        },
        {
          id: 'slide-5',
          title: '아이레벨 사이드 ➔ 측벽 그림자',
          badge: '연출 메모 #5 · 프로시니엄 측벽 투영',
          script: '"좌측 아이레벨 사이드(*SL2-중*)에서 정측면으로 쏘면, 반대편 *프로시니엄 측벽에 1:1 실루엣*이 맺힙니다."',
          highlight: 'yellow',
          fadeTime: 0,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 12,
            showBeamGuide: true,
            showGizmo: false,
            ax: -2.6, az: 0.65,
            bx: 1.6, bz: 0.24,
            lights: [
              { id: 'L1', name: 'Ch.1 아이레벨 사이드', groupId: 'G1', coord: 'SL2-중', on: true, muted: false, type: 'fresnel', target: 'B', spread: 2.4, color: '#fde68a', gelLabel: 'R02 앰버 (3200K)', intensity: 95 }
            ]
          }
        },
        {
          id: 'slide-6',
          title: '-25° 바닥 풋라이트 & 뒷벽 대그림자',
          badge: '연출 메모 #6 · 아래에서 위로 치켜쏘기',
          script: '"앞무대 바닥 *풋라이트(FL-L1)*를 켜면 뒷벽에 *거대한 위협적 그림자*가 솟구칩니다."',
          highlight: 'crimson',
          fadeTime: 0,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 12,
            showBeamGuide: true,
            showGizmo: false,
            ax: -0.6, az: 0.35, aGaze: 'front',
            bx: 1.5, bz: 0.25,
            lights: [
              { id: 'L1', name: 'Ch.1 바닥 풋라이트', groupId: 'G1', coord: 'FL-L1', on: true, muted: false, type: 'fresnel', target: 'A', spread: 2.4, color: '#fb7185', gelLabel: 'R26 라이트레드', intensity: 100 }
            ]
          }
        },
        {
          id: 'slide-7',
          title: '실물 조명(Practical): 스탠드 램프 & 랜턴',
          badge: '연출 메모 #7 · 무대 실물 광원 연출',
          script: '"천장 조명을 끄고 *스탠드 램프*와 *랜턴*만 켜면, 생활 공간 속 은밀한 대화 분위기가 살아납니다."',
          highlight: 'yellow',
          fadeTime: 1.5,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 12,
            showGizmo: false,
            ax: -1.1, az: 0.28, aSit: true,
            bx: 1.25, bz: 0.25,
            tableOn: true, tableX: 0.05, tableZ: 0.34,
            chairAOn: true, chairAX: -1.1, chairAZ: 0.25,
            practicalLampOn: true, lampX: -2.1, lampZ: -0.10,
            practicalLanternOn: true, lanternX: 0.05, lanternZ: 0.34,
            lights: [
              { id: 'L1', name: 'Ch.1 은은한 달빛', groupId: 'G2', coord: 'B4-R2', on: true, muted: false, type: 'fresnel', target: 'B', spread: 2.4, color: '#bae6fd', gelLabel: 'L201 풀CTB (7500K)', intensity: 45 }
            ]
          }
        },
        {
          id: 'slide-8',
          title: '무빙 프로파일: 고보 & 3면 프리즘 회전',
          badge: '연출 메모 #8 · 무빙기 고보·프리즘',
          script: '"*무빙 프로파일*에 *깨진유리 고보*와 *3면 프리즘 회전*을 걸어 인물 주변의 심리적 균열을 투사합니다."',
          highlight: 'crimson',
          fadeTime: 1.5,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 12,
            haze: 55,
            showGizmo: false,
            ax: -0.9, az: 0.22,
            bx: 1.5, bz: 0.15,
            lights: [
              { id: 'L1', name: 'Ch.1 무빙 프로파일', groupId: 'G3', coord: 'B2-L1', on: true, muted: false, type: 'moving_spot', target: 'A', spread: 2.2, color: '#ffffff', gelLabel: 'O/W 순백 (5600K)', intensity: 100, gobo: 'breakup', focus: 90, prism: 3, fxType: 'spin', fxSpeed: 0.8, fxAmp: 80, fxPhase: 0 }
            ]
          }
        },
        {
          id: 'slide-9',
          title: '뮤지컬 넘버: 무빙 빔 & 색교차 펌핑',
          badge: '연출 메모 #9 · 라이브 비트 펌핑',
          script: '"좌·우 *무빙 빔 스윕*과 *180° 위상차 색교차 컬러 펌핑*으로 뮤지컬 클라이맥스를 연출합니다."',
          highlight: 'yellow',
          fadeTime: 0,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 10,
            haze: 70,
            showGizmo: false,
            ax: -1.3, az: 0.25,
            bx: 1.3, bz: 0.25,
            lights: [
              { id: 'L1', name: 'Ch.1 좌 무빙빔', groupId: 'G3', coord: 'B4-L3', on: true, muted: false, type: 'moving_beam', target: 'A', spread: 1.0, color: '#f43f5e', color2: '#38bdf8', colorPumpMode: 'bump', intensity: 100, prism: 3, fxType: 'sweep', fxSpeed: 1.4, fxAmp: 75, fxPhase: 0 },
              { id: 'L2', name: 'Ch.2 우 무빙빔', groupId: 'G3', coord: 'B4-R3', on: true, muted: false, type: 'moving_beam', target: 'B', spread: 1.0, color: '#38bdf8', color2: '#f43f5e', colorPumpMode: 'bump', intensity: 100, prism: 3, fxType: 'sweep', fxSpeed: 1.4, fxAmp: 75, fxPhase: 180 },
              { id: 'L3', name: 'Ch.3 중앙 워시펌핑', groupId: 'G2', coord: 'B2-C', on: true, muted: false, type: 'moving_wash', target: 'center', spread: 2.6, color: '#f43f5e', color2: '#38bdf8', colorPumpMode: 'bump', intensity: 95, fxType: 'color_pump', fxSpeed: 1.4, fxAmp: 90, fxPhase: 0 }
            ]
          }
        },
        {
          id: 'slide-10',
          title: '심화: 팔로우 스팟 & 6셀 LED 바 그룹',
          badge: '연출 메모 #10 · 팔로우 + 멀티셀 LED바',
          script: '"객석 *팔로우 스팟(핀컷)*으로 주인공만 오려내고, 뒷막 바닥 *6셀 LED 바*로 수평선 그라데이션을 만듭니다."',
          highlight: 'yellow',
          fadeTime: 3.0,
          camFrame: 'full',
          state: {
            ...baseState,
            ambient: 10,
            haze: 45,
            showGizmo: false,
            ax: -1.1, az: 0.30,
            bx: 1.7, bz: 0.15,
            lights: [
              { id: 'L1', name: 'Ch.1 주인공 팔로우', groupId: 'G1', coord: 'FOH2-C', on: true, muted: false, type: 'follow_spot', target: 'A', iris: 42, color: '#ffffff', gelLabel: 'O/W 순백 (5600K)', intensity: 100 },
              { id: 'L2', name: 'Ch.2 호리존트 LED바', groupId: 'G3', coord: 'B6-C', on: true, muted: false, type: 'led_bar', target: 'free', focusX: 0, focusZ: -0.78, ledCellMode: 'grad2', color: '#f43f5e', color2: '#38bdf8', intensity: 95 }
            ]
          }
        }
      ];
    }

    let deckQuotaWarned = false;
    function saveDeck() {
      if (window.USE_LOCAL_FS) {
        // Local folder mode: projects/_autosave.json (debounced 1.2 s) + a small browser mirror as a crash net
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ slides, currentSlideIdx }));
          localStorage.setItem(DECK_SAVED_AT_KEY, String(Date.now()));
        } catch (e) {}
        scheduleDeckAutosaveToDisk();
        return;
      }
      try {
        // Pawn images live in their own permanent library key (tooFarStage_pawnLib_v1), not in the deck
        bigStoreSet(STORAGE_KEY, JSON.stringify({ slides, currentSlideIdx }));
        localStorage.setItem(DECK_SAVED_AT_KEY, String(Date.now()));
        deckQuotaWarned = false;
      } catch (e) {
        if (!deckQuotaWarned) {
          deckQuotaWarned = true;
          showToast('⚠️ 브라우저 저장 용량(약 5MB)이 가득 찼습니다. 안 쓰는 외형 이미지를 삭제하거나 JSON으로 내보내 주세요.');
        }
      }
    }

    function loadDeck() {
      loadPawnLibrary();
      loadPropLibrary();
      // Local folder mode: the deck chosen by initLocalFsBackend (projects/_autosave.json or a newer mirror)
      const fsDeck = window.USE_LOCAL_FS ? LOCAL_FS.bootDeck : null;
      if (fsDeck && Array.isArray(fsDeck.slides) && fsDeck.slides.length > 0) {
        slides = fsDeck.slides;
        currentSlideIdx = Math.min(fsDeck.currentSlideIdx || 0, slides.length - 1);
        return;
      }
      try {
        const raw = bigStoreGet(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          // Legacy migration: images previously stored inside the deck (assetBank) move to the permanent library
          if (parsed.assetBank && mergeIntoPawnLibrary(parsed.assetBank) > 0) {
            if (savePawnLibraryNow()) {
              delete parsed.assetBank;
              try { bigStoreSet(STORAGE_KEY, JSON.stringify(parsed)); } catch (e2) {}
            }
          }
          if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
            slides = parsed.slides;
            currentSlideIdx = Math.min(parsed.currentSlideIdx || 0, slides.length - 1);
            return;
          }
        }
      } catch (e) {}
      slides = getDefaultSlides();
      currentSlideIdx = 0;
    }

    function syncCurrentSlideState() {
      if (!slides[currentSlideIdx]) return;
      slides[currentSlideIdx].state = JSON.parse(JSON.stringify(stageState));
      saveDeck();
    }

    function goToSlide(idx, playSound = true, fromAutoCue = false) {
      if (idx < 0 || idx >= slides.length) return;
      if (!fromAutoCue && isAutoCuePlaying) stopAutoCuePlay();
      if (playSound) playTriggerSound('click');

      const prevAmbient = stageState.ambient ?? 100;
      const prevCycInt = stageState.cycIntensity ?? 85;
      const prevLightMap = {};
      (stageState.lights || []).forEach(f => { prevLightMap[f.id] = f.on ? (f.intensity ?? 90) : 0; });

      currentSlideIdx = idx;
      soloLightId = null;
      soloAreaCode = null;
      selectedFixtureIds.clear();
      lastCheckedFixIdx = null;
      const slide = slides[currentSlideIdx];
      if (!slide) return;

      stageState = JSON.parse(JSON.stringify(slide.state));
      ensureLightsArray(stageState);
      selectedLightIdx = 0;
      resetUndoHistory();

      const fadeDur = Number(slide.fadeTime) || 0;
      if (playSound && fadeDur > 0) {
        const toLightMap = {};
        stageState.lights.forEach(f => {
          toLightMap[f.id] = f.on ? (f.intensity ?? 90) : 0;
          if (f.on) f.intensity = prevLightMap[f.id] ?? 0;
        });
        cueFadeState = {
          startMs: performance.now(),
          duration: fadeDur,
          fromAmbient: prevAmbient,
          toAmbient: stageState.ambient ?? 14,
          fromCycInt: prevCycInt,
          toCycInt: stageState.cycIntensity ?? 85,
          fromLightMap: prevLightMap,
          toLightMap
        };
      } else {
        cueFadeState = null;
      }

      setCameraFrame(slide.camFrame || 'full', false);

      document.getElementById('input-slide-title').value = slide.title;
      document.getElementById('input-badge').value = slide.badge;
      document.getElementById('input-script').value = slide.script;
      if (document.getElementById('select-slide-fade')) {
        document.getElementById('select-slide-fade').value = String(fadeDur);
      }

      syncUIFromState();
      renderDioramaStage();
      updateBottomBarUI();
      renderSlideDeckUI();
      saveDeck();
    }

    function stepSlide(delta, fromAutoCue = false) {
      let next = currentSlideIdx + delta;
      if (next >= slides.length) next = 0;
      if (next < 0) next = slides.length - 1;
      goToSlide(next, true, fromAutoCue);
    }

    function cycleQuickFadeTime() {
      const slide = slides[currentSlideIdx];
      if (!slide) return;
      playTriggerSound('click');
      const steps = [0, 1.5, 3.0, 5.0];
      const cur = Number(slide.fadeTime) || 0;
      const next = steps[(steps.indexOf(cur) + 1) % steps.length];
      slide.fadeTime = next;
      if (document.getElementById('select-slide-fade')) document.getElementById('select-slide-fade').value = String(next);
      updateBottomBarUI();
      saveDeck();
      showToast(`현재 장표 전환 페이드 시간: ${next.toFixed(1)}초`);
    }

    function updateBottomBarUI() {
      const slide = slides[currentSlideIdx];
      if (!slide) return;
      document.getElementById('display-badge').textContent = slide.badge;
      document.getElementById('display-slide-title-sub').textContent = `장표 #${currentSlideIdx + 1} · ${slide.title}`;
      document.getElementById('telemetry-slide-badge').textContent = `#${currentSlideIdx + 1}`;
      document.getElementById('mini-counter').textContent = `${currentSlideIdx + 1}/${slides.length}`;
      const slimCounter = document.getElementById('mini-counter-slim');
      if (slimCounter) slimCounter.textContent = `${currentSlideIdx + 1}/${slides.length}`;
      const slimTitle = document.getElementById('footer-slim-title');
      if (slimTitle) slimTitle.textContent = `#${currentSlideIdx + 1} · ${slide.title}`;
      document.getElementById('deck-total-label').textContent = `총 ${slides.length}장`;

      const fadeBtn = document.getElementById('btn-quick-fade');
      if (fadeBtn) fadeBtn.textContent = `⏱️ Fade: ${(Number(slide.fadeTime) || 0).toFixed(1)}s`;

      const wrap = document.getElementById('display-script-wrapper');
      wrap.className = `text-sm sm:text-base md:text-lg font-black tracking-tight text-stone-900 leading-snug ${
        slide.highlight === 'crimson' ? 'script-line-crimson' : 'script-line-yellow'
      }`;
      document.getElementById('display-script').innerHTML = formatHighlightedScript(slide.script, slide.highlight);
    }

    function renderSlideDeckUI() {
      const pills = document.getElementById('ppt-pills-container');
      const list = document.getElementById('slide-list-container');
      pills.innerHTML = '';
      list.innerHTML = '';

      slides.forEach((sl, idx) => {
        const active = idx === currentSlideIdx;
        const btn = document.createElement('button');
        btn.className = `slide-pill paper-btn px-2 py-0.5 rounded-xl text-[11px] font-extrabold shrink-0 ${active ? 'active' : ''}`;
        btn.innerHTML = `#${idx + 1} <span class="font-bold text-[10px] hidden md:inline">${escHtml(sl.title)}</span>`;
        btn.onclick = () => goToSlide(idx, true);
        pills.appendChild(btn);

        const row = document.createElement('div');
        row.className = `p-1.5 rounded-xl border-2 border-stone-800 cursor-pointer text-[11px] flex justify-between items-center ${active ? 'bg-amber-300 text-stone-900 font-black shadow-[2px_2px_0px_#231f20]' : 'bg-white text-stone-700 font-bold'}`;
        row.innerHTML = `<span class="truncate">#${idx + 1} · ${escHtml(sl.title)}</span><span class="font-mono-tech text-[9.5px] shrink-0">${(Number(sl.fadeTime) || 0).toFixed(1)}s</span>`;
        row.onclick = () => goToSlide(idx, true);
        list.appendChild(row);
      });
    }

    function onSlideTextEdited() {
      const slide = slides[currentSlideIdx];
      if (!slide) return;
      slide.title = document.getElementById('input-slide-title').value;
      slide.badge = document.getElementById('input-badge').value;
      slide.script = document.getElementById('input-script').value;
      slide.fadeTime = parseFloat(document.getElementById('select-slide-fade')?.value) || 0;
      updateBottomBarUI();
      renderSlideDeckUI();
      saveDeck();
    }

    function setHighlightStyle(style) {
      if (!slides[currentSlideIdx]) return;
      slides[currentSlideIdx].highlight = style;
      updateBottomBarUI();
      saveDeck();
    }

    function addNewSlide() {
      const cur = slides[currentSlideIdx];
      slides.splice(currentSlideIdx + 1, 0, {
        id: 'slide-' + Date.now(),
        title: `새 무대 장표 #${slides.length + 1}`,
        badge: `연출 메모 #${slides.length + 1}`,
        script: cur ? cur.script : '"*결정적 대사 한 줄*을 입력하세요."',
        highlight: 'yellow',
        fadeTime: 0,
        camFrame: 'full',
        state: JSON.parse(JSON.stringify(stageState))
      });
      goToSlide(currentSlideIdx + 1, true);
    }

    function duplicateCurrentSlide() {
      const cur = JSON.parse(JSON.stringify(slides[currentSlideIdx]));
      cur.id = 'slide-' + Date.now();
      cur.title += ' (복제)';
      slides.splice(currentSlideIdx + 1, 0, cur);
      goToSlide(currentSlideIdx + 1, true);
    }

    function deleteCurrentSlide() {
      if (slides.length <= 1) return;
      const title = slides[currentSlideIdx]?.title || '';
      if (!confirm(`${currentSlideIdx + 1}번 장표 [${title}]를 지울까요?\n지운 장표는 되돌릴 수 없습니다.`)) return;
      slides.splice(currentSlideIdx, 1);
      goToSlide(Math.max(0, currentSlideIdx - 1), true);
    }

    function resetToDefaultDeck() {
      if (!confirm(`장표 ${slides.length}장을 모두 지우고 기본 교보재 10장으로 바꿀까요?\n지금 장표는 되돌릴 수 없습니다. 필요하면 먼저 JSON으로 내보내 두세요.`)) return;
      slides = getDefaultSlides();
      goToSlide(0, true);
      showToast('10대 심화 조명·매직시트·체이스 교보재 장표로 초기화되었습니다.');
    }

    function exportCueSheetJSON() {
      const blob = new Blob([JSON.stringify({ slides, currentSlideIdx, globalPawnLibrary, globalPropLibrary }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stage_lighting_cuesheet_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('큐시트 JSON 파일이 저장되었습니다.');
    }

    function importCueSheetJSON(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result || '{}');
          if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
            const libCount = mergeIntoPawnLibrary(parsed.globalPawnLibrary) + mergeIntoPawnLibrary(parsed.assetBank);
            if (libCount > 0) savePawnLibraryNow();
            if (mergeIntoPropLibrary(parsed.globalPropLibrary) > 0) savePropLibraryNow();
            slides = parsed.slides;
            goToSlide(0, true);
            showToast('큐시트 JSON 파일을 불러왔습니다.');
          }
        } catch (err) {
          showToast('올바른 큐시트 JSON 파일이 아닙니다.');
        }
      };
      reader.readAsText(file);
    }

    // ---- projects/ folder: named save / open (the .json download / upload above stays as it was) ----
    function applyLoadedProject(parsed, label) {
      if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
        showToast('올바른 프로젝트(장표) 파일이 아닙니다.');
        return false;
      }
      // Projects exported with their libraries (큐시트 .json) also bring their characters / props along
      const libCount = mergeIntoPawnLibrary(parsed.globalPawnLibrary) + mergeIntoPawnLibrary(parsed.assetBank);
      if (libCount > 0) savePawnLibraryNow();
      if (mergeIntoPropLibrary(parsed.globalPropLibrary) > 0) savePropLibraryNow();
      slides = parsed.slides;
      goToSlide(Math.max(0, Math.min(parsed.currentSlideIdx || 0, slides.length - 1)), true);
      showToast(`${label} 프로젝트를 불러왔습니다.`);
      return true;
    }

    async function saveProjectToFolder() {
      if (!window.USE_LOCAL_FS) {
        showToast('로컬 서버가 꺼져 있습니다. 너먼연_실행.bat으로 열면 projects/ 폴더에 저장됩니다. (지금은 장표 탭의 [파일로 저장]을 써 주세요)');
        return;
      }
      const raw = prompt('projects/ 폴더에 저장할 프로젝트 이름', LOCAL_FS.projectName || '내 프로젝트');
      if (raw === null) return;
      const name = raw.trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/\.json$/i, '').slice(0, 60);
      if (!name || /^\.+$/.test(name)) { showToast('프로젝트 이름을 입력해 주세요.'); return; }
      const r = await saveProjectFileToDisk(name, deckPayload());
      if (r && r.ok) {
        LOCAL_FS.projectName = name;
        showToast(`projects/${name}.json 에 저장했습니다.`);
      } else {
        showToast('⚠️ 저장하지 못했습니다. 이름에 한글·영문·숫자·공백·-·_ 만 써 주세요.');
      }
    }

    function closeProjectFolderPicker() {
      document.getElementById('project-folder-picker')?.remove();
    }

    async function openProjectFromFolder() {
      if (!window.USE_LOCAL_FS) {
        showToast('로컬 서버가 꺼져 있습니다. 너먼연_실행.bat으로 열면 projects/ 폴더를 바로 열 수 있습니다. (지금은 장표 탭의 [파일 열기]를 써 주세요)');
        return;
      }
      const list = await fsFetchJson('/api/projects', {}, 10000);
      if (!Array.isArray(list)) { showToast('⚠️ projects/ 폴더를 읽지 못했습니다.'); return; }
      closeProjectFolderPicker();
      const esc = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
      const rows = list.length ? list.map(p => `
          <button data-project="${esc(p.name)}" class="paper-btn w-full px-2 py-1 rounded-lg text-left text-[11px] font-extrabold flex justify-between items-center gap-2 ${p.name === '_autosave' ? 'bg-amber-100' : ''}">
            <span class="truncate">${p.name === '_autosave' ? '⏱️ 자동저장 (_autosave)' : '📄 ' + esc(p.name)}</span>
            <span class="font-mono-tech text-[9.5px] shrink-0 text-stone-600">${when(p.modified)}</span>
          </button>`).join('')
        : '<div class="text-[11px] text-stone-600 font-bold py-2">projects/ 폴더에 저장된 프로젝트가 없습니다.</div>';
      const wrap = document.createElement('div');
      wrap.id = 'project-folder-picker';
      wrap.className = 'fixed inset-0 z-[90] flex items-center justify-center bg-black/30';
      wrap.innerHTML = `
        <div class="paper-card rounded-2xl p-3 w-[320px] max-w-[92vw] space-y-2 text-stone-900">
          <div class="flex justify-between items-center">
            <span class="font-black text-xs">📂 프로젝트 폴더 열기 <span class="text-stone-500 font-bold">(projects/)</span></span>
            <button data-close class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold">✕</button>
          </div>
          <div class="space-y-1 max-h-[50vh] overflow-y-auto pr-1">${rows}</div>
        </div>`;
      wrap.addEventListener('click', async (e) => {
        if (e.target === wrap || e.target.closest('[data-close]')) { closeProjectFolderPicker(); return; }
        const btn = e.target.closest('[data-project]');
        if (!btn) return;
        const name = btn.getAttribute('data-project');
        closeProjectFolderPicker();
        const parsed = await fsFetchJson(`/api/projects/load?name=${encodeURIComponent(name)}`, {}, 30000);
        if (applyLoadedProject(parsed, name === '_autosave' ? '자동저장' : `[${name}]`) && name !== '_autosave') LOCAL_FS.projectName = name;
      });
      document.body.appendChild(wrap);
    }

    function switchTab(tab) {
      ['lights', 'pawns', 'props', 'slides'].forEach(t => {
        document.getElementById(`tab-${t}`)?.classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (btn) {
          btn.className = t === tab
            ? 'py-2.5 px-1 bg-[#fffdf9] text-stone-900 border-b-4 border-amber-500 transition font-black'
            : 'py-2.5 px-1 text-stone-500 hover:text-stone-900 transition font-bold';
        }
      });
    }

    let isMinimapCollapsed = false;
    function toggleMinimapCollapse() {
      isMinimapCollapsed = !isMinimapCollapsed;
      document.getElementById('minimap-body')?.classList.toggle('hidden', isMinimapCollapsed);
      const btn = document.getElementById('btn-minimap-collapse');
      if (btn) btn.textContent = isMinimapCollapsed ? '➕' : '➖';
    }

    let isDrawerOpen = true;
    function toggleRightDrawer() {
      isDrawerOpen = !isDrawerOpen;
      const deck = document.getElementById('ui-right-deck');
      deck.classList.toggle('translate-x-[110%]', !isDrawerOpen);
      document.getElementById('drawer-toggle-label').textContent = isDrawerOpen ? '도구 접기' : '도구 열기';
    }

    // [H] shooting clean view: panels hidden + every editor helper graphic off the stage
    // (captureSettings.cleanViewMode is what the renderer reads; isClean stays as the panel flag)
    let isClean = false;
    function toggleCleanMode() {
      isClean = !isClean;
      captureSettings.cleanViewMode = isClean;
      document.getElementById('ui-top-bar').classList.toggle('hidden', isClean);
      document.getElementById('ui-right-deck').classList.toggle('hidden', isClean);
      document.getElementById('ui-minimap').classList.toggle('hidden', isClean);
      document.getElementById('ui-ppt-navbar').classList.toggle('hidden', isClean);
      document.getElementById('clean-mode-hud').classList.toggle('hidden', !isClean);
      if (isClean) document.getElementById('ui-nav-shortcuts')?.classList.add('hidden');
      applyFooterMinimizedUI();
      renderDioramaStage();
      if (typeof refreshNavHud === 'function') refreshNavHud();
    }

    // ---- Phone layout: body.is-mobile + inspector as a bottom sheet (body[data-sheet] peek / half / full) ----
    const MOBILE_MQ = window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 500px)');
    const MOBILE_SHEET_STEPS = ['peek', 'half', 'full'];
    const isMobileLayout = () => document.body.classList.contains('is-mobile');

    function setMobileSheet(step) {
      document.body.dataset.sheet = step;
      document.getElementById('m-sheet-handle')?.setAttribute('aria-label', step === 'full' ? '도구 시트 내리기' : '도구 시트 올리기');
      // the selection HUD sits above the footer, which moves with the sheet
      setTimeout(() => { if (typeof refreshNavHud === 'function') refreshNavHud(); }, 220);
    }

    function stepMobileSheet(dir) {
      const i = Math.max(0, MOBILE_SHEET_STEPS.indexOf(document.body.dataset.sheet));
      setMobileSheet(MOBILE_SHEET_STEPS[Math.max(0, Math.min(MOBILE_SHEET_STEPS.length - 1, i + dir))]);
    }

    // tap: peek → half → full → peek
    function cycleMobileSheet() {
      const i = Math.max(0, MOBILE_SHEET_STEPS.indexOf(document.body.dataset.sheet));
      setMobileSheet(MOBILE_SHEET_STEPS[(i + 1) % MOBILE_SHEET_STEPS.length]);
    }

    function applyMobileLayout() {
      document.body.classList.toggle('is-mobile', MOBILE_MQ.matches);
      if (!MOBILE_MQ.matches) return;
      if (!document.body.dataset.sheet) setMobileSheet('peek');
      // slim slide dock (title + prev / next); not saved as the desktop preference
      if (!footerMinimized) { footerMinimized = true; applyFooterMinimizedUI(); }
    }

    function initMobileLayout() {
      applyMobileLayout();
      if (MOBILE_MQ.addEventListener) MOBILE_MQ.addEventListener('change', applyMobileLayout);

      const handle = document.getElementById('m-sheet-handle');
      let startY = null;
      handle?.addEventListener('pointerdown', (e) => { startY = e.clientY; handle.setPointerCapture?.(e.pointerId); });
      handle?.addEventListener('pointerup', (e) => {
        if (startY === null) return;
        const dy = e.clientY - startY;
        startY = null;
        if (Math.abs(dy) < 10) cycleMobileSheet();
        else stepMobileSheet(dy < 0 ? 1 : -1);
      });
      handle?.addEventListener('pointercancel', () => { startY = null; });
      handle?.addEventListener('click', (e) => { if (e.detail === 0) cycleMobileSheet(); });   // keyboard Enter / Space

      // picking a tab while the sheet is down opens it
      document.querySelector('#ui-right-deck > .grid')?.addEventListener('click', () => {
        if (isMobileLayout() && document.body.dataset.sheet === 'peek') setMobileSheet('half');
      });
      // touching the stage while the sheet covers it brings the sheet down to half
      document.getElementById('diorama-viewport')?.addEventListener('pointerdown', () => {
        if (isMobileLayout() && document.body.dataset.sheet === 'full') setMobileSheet('half');
      });
      // first-run hints: the follow-along tour (js/guide_helper.js)
    }

    // Installed-app (PWA) shell cache — only off localhost: the PC local server keeps working without it
    function registerAppServiceWorker() {
      if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
      if (['localhost', '127.0.0.1'].includes(location.hostname)) return;
      const hadWorker = !!navigator.serviceWorker.controller;   // first install ever → nothing to "update"
      navigator.serviceWorker.register('./sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w?.addEventListener('statechange', () => {
            // app files are fetched network-first, so a page opened in the last few seconds already runs the
            // new code; only a page that has been open a while (installed app left in the background) is stale
            if (w.state === 'activated' && hadWorker && performance.now() > 15000) showAppUpdateBanner();
          });
        });
        // an installed app can stay open for days: look for a new version whenever it comes back to the front
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      }).catch(() => {});
    }

    function showAppUpdateBanner() {
      if (document.getElementById('app-update-banner')) return;
      const bar = document.createElement('div');
      bar.id = 'app-update-banner';
      bar.setAttribute('role', 'status');
      bar.className = 'paper-card fixed left-1/2 -translate-x-1/2 z-[70] rounded-2xl px-3 py-2 flex items-center gap-2 text-[13px] font-bold text-stone-900';
      bar.style.top = 'calc(env(safe-area-inset-top, 0px) + 64px)';
      bar.innerHTML = '<span>새 버전이 올라왔어요.</span>'
        + '<button type="button" class="paper-btn btn-primary px-3 py-1 rounded-xl text-[12px] font-black">지금 적용</button>'
        + '<button type="button" class="guide-quiet" aria-label="나중에">나중에</button>';
      const [apply, later] = bar.querySelectorAll('button');
      apply.addEventListener('click', () => location.reload());   // work is already autosaved
      later.addEventListener('click', () => bar.remove());
      document.body.appendChild(bar);
    }

    // Ctrl+D: the current slide (deep copy) becomes the next cut
    function duplicateSlideAsNextCut() {
      if (typeof syncCurrentSlideState === 'function') syncCurrentSlideState();
      const copy = JSON.parse(JSON.stringify(slides[currentSlideIdx]));
      copy.id = 'slide-' + Date.now();
      slides.splice(currentSlideIdx + 1, 0, copy);
      goToSlide(currentSlideIdx + 1, false);
      showToast('현재 장표를 다음 컷으로 복제했습니다.');
    }

    // ---- Basic editing shortcuts: copy / cut / paste / delete / save / open ----------------
    // In-app clipboard (survives slide changes): one stage item (custom prop · extra pawn) or a whole cut
    let stageClipboard = null;   // { kind: 'prop' | 'pawn' | 'light' | 'slide', data, pasteCount }
    // What Ctrl+C / X follows: the last thing touched — a light channel or a stage actor
    let lastEditFocus = null;    // 'light' | 'actor'
    function noteEditFocus(kind) { lastEditFocus = kind; }

    // Main pawn A / B as an extra-pawn record (same look: picture, face, expression, facing, sit…)
    function mainPawnToExtraRecord(who) {
      const rec = {};
      Object.keys(MAIN_PAWN_PROP_SUFFIX).forEach(prop => { rec[prop] = pawnGet(stageState, who, prop); });
      rec.x = pawnGet(stageState, who, 'x');
      rec.z = pawnGet(stageState, who, 'z');
      rec.riser = pawnGet(stageState, who, 'riser');
      return JSON.parse(JSON.stringify(rec));
    }

    function getSelectedCopyableItem() {
      const id = editorState.selectedActorId;
      if (!id || !isSelectableIdPresent(stageState, id)) return null;
      if (isCustomPropId(id)) return { kind: 'prop', item: findCustomProp(stageState, id) };
      if (String(id).startsWith('xp-')) return { kind: 'pawn', item: findExtraPawn(stageState, id) };
      if (id === 'pawnA' || id === 'pawnB') return { kind: 'pawn', item: mainPawnToExtraRecord(id === 'pawnA' ? 'A' : 'B'), main: true };
      return { kind: 'fixed', label: getSelectableActorLabel(stageState, id) };
    }

    function copySelectedLightToClipboard(silent = false) {
      ensureLightsArray(stageState);
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) { if (!silent) showToast('복사할 조명 채널이 없습니다.'); return false; }
      stageClipboard = { kind: 'light', data: JSON.parse(JSON.stringify(fix)), pasteCount: 0 };
      if (!silent) showToast(`조명 [${fix.name || `Ch.${selectedLightIdx + 1}`}] 복사 · Ctrl+V로 새 채널 붙여넣기 (다른 장표에도 가능)`);
      return true;
    }

    function copySelectionToClipboard(silent = false) {
      if (lastEditFocus === 'light') return copySelectedLightToClipboard(silent);
      const sel = getSelectedCopyableItem();
      if (sel && sel.kind === 'fixed') {
        showToast(`[${sel.label}]은(는) 복사할 수 없습니다. (인물·올린 소품·조명만 복사)`);
        return false;
      }
      if (sel && sel.item) {
        stageClipboard = { kind: sel.kind, data: JSON.parse(JSON.stringify(sel.item)), pasteCount: 0 };
        if (!silent) showToast(`[${sel.item.name || '항목'}] 복사 · Ctrl+V로 붙여넣기 (다른 장표에도 가능)`);
        return true;
      }
      // nothing selected → the whole current cut
      if (typeof syncCurrentSlideState === 'function') syncCurrentSlideState();
      stageClipboard = { kind: 'slide', data: JSON.parse(JSON.stringify(slides[currentSlideIdx])), pasteCount: 0 };
      if (!silent) showToast(`현재 장표 #${currentSlideIdx + 1} 전체 복사 · Ctrl+V로 다음 칸에 붙여넣기`);
      return true;
    }

    function cutSelectionToClipboard() {
      if (lastEditFocus === 'light') {
        ensureLightsArray(stageState);
        if (stageState.lights.length <= 1) { showToast('조명 채널은 최소 1개가 남아야 해서 잘라낼 수 없습니다. (Ctrl+C로 복사)'); return; }
        if (!copySelectedLightToClipboard(true)) return;
        removeFixture(selectedLightIdx);
        showToast(`조명 [${stageClipboard.data.name || '조명'}] 잘라내기 · Ctrl+V로 붙여넣기`);
        return;
      }
      const sel = getSelectedCopyableItem();
      if (!sel) { showToast('잘라낼 인물·소품·조명을 먼저 선택하세요. (Tab · 클릭 · J/K)'); return; }
      if (sel.main) { showToast('말A·말B는 잘라낼 수 없습니다. Ctrl+C로 복사하면 같은 모습의 새 인물로 붙여넣을 수 있어요.'); return; }
      if (!copySelectionToClipboard(true)) return;
      deleteSelectedStageItem(true);
      showToast(`[${stageClipboard.data.name || '항목'}] 잘라내기 · Ctrl+V로 붙여넣기`);
    }

    function pasteFromClipboard() {
      if (!stageClipboard) { showToast('붙여넣을 내용이 없습니다. 먼저 Ctrl+C로 복사하세요.'); return; }
      const cb = stageClipboard;
      if (cb.kind === 'slide') {
        const copy = JSON.parse(JSON.stringify(cb.data));
        copy.id = 'slide-' + Date.now();
        slides.splice(currentSlideIdx + 1, 0, copy);
        goToSlide(currentSlideIdx + 1, false);
        showToast(`복사한 장표를 #${currentSlideIdx + 1} 에 붙여넣었습니다.`);
        return;
      }
      if (cb.kind === 'light') {
        // a new channel with the same type · coordinate · aim · colour · FX (area-auto tags dropped)
        ensureLightsArray(stageState);
        const clone = JSON.parse(JSON.stringify(cb.data));
        clone.id = 'L' + Date.now() + Math.random().toString(36).slice(2, 5);
        delete clone.areaCode;
        delete clone.areaRole;
        const nextNum = stageState.lights.length + 1;
        clone.name = `Ch.${nextNum} ${(cb.data.name || '').replace(/^Ch\.\d+\s*/, '')}`.trim();
        stageState.lights.push(clone);
        selectedLightIdx = stageState.lights.length - 1;
        lastEditFocus = 'light';
        if ((stageState.ambient ?? 100) >= 80 && clone.on) stageState.ambient = 14;
        playTriggerSound('click');
        commitStageChanges();
        showToast(`조명 [${clone.name}] 붙여넣기 · 같은 위치·색·효과 (Ctrl+Z 되돌리기)`);
        return;
      }
      const s = stageState;
      cb.pasteCount += 1;
      const newId = (cb.kind === 'prop' ? 'cp-' : 'xp-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const pos = clampStagePos(cb.data.x + 0.4 * cb.pasteCount, cb.data.z + 0.06 * cb.pasteCount, s);
      let pasted;
      if (cb.kind === 'prop') {
        if (!globalPropLibrary[cb.data.assetId]) { showToast('⚠️ 이 소품의 그림이 보관함에서 삭제되어 붙여넣을 수 없습니다.'); return; }
        pasted = normalizeCustomProp({ ...JSON.parse(JSON.stringify(cb.data)), id: newId, x: pos.x, z: pos.z });
        if (!Array.isArray(s.customProps)) s.customProps = [];
        s.customProps.push(pasted);
      } else {
        if (!Array.isArray(s.extraPawns)) s.extraPawns = [];
        const src = JSON.parse(JSON.stringify(cb.data));
        pasted = normalizeExtraPawn({ ...src, id: newId, name: getNextExtraPawnName(s), x: pos.x, z: pos.z }, s.extraPawns.length, PAWN_FACE_SCHEMA);
        s.extraPawns.push(pasted);
      }
      editorState.selectedActorId = pasted.id;
      lastEditFocus = 'actor';
      playTriggerSound('click');
      commitStageChanges();
      if (typeof refreshNavHud === 'function') refreshNavHud();
      showToast(`[${pasted.name || '항목'}] 붙여넣기 · 방향키로 위치 조정 (Ctrl+Z 되돌리기)`);
    }

    function deleteSelectedStageItem(silent = false) {
      const sel = getSelectedCopyableItem();
      if (!sel) { if (!silent) showToast('지울 추가 인물·소품을 먼저 선택하세요.'); return; }
      if (sel.kind === 'fixed' || sel.main) { if (!silent) showToast(`[${sel.label || pawnDisplayName(editorState.selectedActorId === 'pawnA' ? 'A' : 'B')}]은(는) 기본 배우라 지울 수 없습니다.`); return; }
      const id = sel.item.id;
      editorState.selectedActorId = null;
      if (sel.kind === 'prop') {
        if (silent) { stageState.customProps = stageState.customProps.filter(p => p.id !== id); commitStageChanges(); }
        else deleteCustomProp(id);
      } else {
        if (silent) { stageState.extraPawns = stageState.extraPawns.filter(p => p.id !== id); commitStageChanges(); }
        else deleteExtraPawn(id);
      }
      if (typeof refreshNavHud === 'function') refreshNavHud();
    }

    // Ctrl+S: a project opened / saved under a name is overwritten silently; otherwise ask for a name
    async function quickSaveProject() {
      if (!window.USE_LOCAL_FS) {
        saveDeck();
        showToast('브라우저에 저장했습니다. (PC 폴더 저장은 너먼연_실행.bat으로 열었을 때)');
        return;
      }
      if (!LOCAL_FS.projectName) { saveProjectToFolder(); return; }
      if (typeof syncCurrentSlideState === 'function') syncCurrentSlideState();
      const r = await saveProjectFileToDisk(LOCAL_FS.projectName, deckPayload());
      showToast(r && r.ok ? `projects/${LOCAL_FS.projectName}.json 저장 완료` : '⚠️ 저장하지 못했습니다. Ctrl+Shift+S로 다른 이름 저장을 해 보세요.');
    }

    // ---- Lighting shortcuts: always act on the selected channel (selectedLightIdx) ----------
    const LIGHT_FX_CYCLE = ['none', 'pump', 'color_pump', 'strobe', 'spin', 'sweep', 'wave'];
    const LIGHT_FX_LABELS = { none: '없음', pump: '펌프', color_pump: '컬러 펌프', strobe: '스트로브', spin: '스핀', sweep: '좌우 스윕', wave: '앞뒤 웨이브' };

    function getSelectedLightForKey() {
      ensureLightsArray(stageState);
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) showToast('조명 채널이 없습니다. N 키로 새 조명을 추가하세요.');
      else lastEditFocus = 'light';
      return fix || null;
    }

    function lightTag(fix) {
      return `${fix.name || `Ch.${selectedLightIdx + 1}`}`;
    }

    function keyStepLight(delta) {
      ensureLightsArray(stageState);
      if (!stageState.lights.length) { getSelectedLightForKey(); return; }
      stepSelectedFixture(delta);
      const fix = stageState.lights[selectedLightIdx];
      showToast(`[${lightTag(fix)}] 선택 (${selectedLightIdx + 1}/${stageState.lights.length}) · ${fix.on ? `켜짐 ${fix.intensity ?? 90}%` : '꺼짐'}`);
    }

    function keyToggleLightOn() {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      fix.on = !fix.on;
      if (fix.on && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      playTriggerSound('click');
      commitStageChanges();
      showToast(`[${lightTag(fix)}] ${fix.on ? '켜기' : '끄기'}`);
    }

    function keyNudgeLightIntensity(delta) {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      fix.intensity = Math.max(0, Math.min(100, Math.round((fix.intensity ?? 90) + delta)));
      if (fix.intensity > 0 && !fix.on) fix.on = true;
      commitStageChanges();
      showToast(`[${lightTag(fix)}] 밝기 ${fix.intensity}%`);
    }

    function keyNudgeLightSpread(delta) {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      if (fix.type === 'follow_spot') {
        fix.iris = Math.max(20, Math.min(100, Math.round((Number(fix.iris) || 65) + delta * 40)));
        commitStageChanges();
        showToast(`[${lightTag(fix)}] 아이리스 ${fix.iris}%`);
        return;
      }
      const base = Number(fix.spread) || (fix.type === 'moving_beam' ? 0.95 : 2.35);
      fix.spread = Number(Math.max(0.4, Math.min(6, base + delta)).toFixed(2));
      commitStageChanges();
      showToast(`[${lightTag(fix)}] 빔 지름 ${fix.spread.toFixed(2)}m`);
    }

    function keyToggleLightSolo() {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      toggleFixtureSolo(fix.id);
      showToast(soloLightId ? `[${lightTag(fix)}] 솔로 (나머지 조명 잠시 끔)` : '솔로 해제');
    }

    function keyToggleLightMute() {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      toggleFixtureMute(selectedLightIdx);
      showToast(`[${lightTag(fix)}] ${fix.muted ? '뮤트' : '뮤트 해제'}`);
    }

    function keyCycleLightFx() {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      const moving = isMovingFixture(fix);
      const list = LIGHT_FX_CYCLE.filter(fx => moving || !['spin', 'sweep', 'wave'].includes(fx));
      const next = list[(list.indexOf(fix.fxType || 'none') + 1) % list.length];
      setFixtureFx(next);
      showToast(`[${lightTag(fix)}] 효과: ${LIGHT_FX_LABELS[next]}${moving ? '' : ' (스핀·스윕·웨이브는 무빙 조명만)'}`);
    }

    function keyDeleteSelectedLight() {
      const fix = getSelectedLightForKey();
      if (!fix) return;
      const name = lightTag(fix);
      const before = stageState.lights.length;
      removeFixture(selectedLightIdx);
      if (stageState.lights.length < before) showToast(`[${name}] 조명 삭제 (Ctrl+Z로 되돌리기)`);
    }

    // ---- Character shortcuts: act on the selected pawn (A · B · extra pawn) ----------------
    function getSelectedPawnWhoForKey(what) {
      const who = selectedActorToWho(editorState.selectedActorId);
      if (!who) showToast(`${what}: 인물을 먼저 선택하세요 (Tab 또는 클릭).`);
      return who || null;
    }

    function keyStepPawnEmotion(delta) {
      const who = getSelectedPawnWhoForKey('표정 바꾸기');
      if (!who) return;
      const keys = Object.keys(EMOTION_LABELS);
      const cur = keys.indexOf(normalizeEmotionKey(pawnGet(stageState, who, 'emo') || 'neutral'));
      const next = keys[((cur < 0 ? 0 : cur) + delta + keys.length) % keys.length];
      setEmotion(who, next);
      showToast(`${EMOTION_ICONS[next]} ${pawnDisplayName(who)} 표정: ${EMOTION_LABELS[next]} (${keys.indexOf(next) + 1}/${keys.length})`);
    }

    function keySetPawnEmotion(emo) {
      const who = getSelectedPawnWhoForKey('표정 바꾸기');
      if (!who || !emo || !EMOTION_LABELS[emo]) return;
      setEmotion(who, emo);
      showToast(`${EMOTION_ICONS[emo]} ${pawnDisplayName(who)} 표정: ${EMOTION_LABELS[emo]}`);
    }

    function keyTogglePawnSit() {
      const who = getSelectedPawnWhoForKey('앉기/서기');
      if (!who) return;
      togglePawnSit(who);
      const sitting = who === 'A' ? stageState.aSit : who === 'B' ? stageState.bSit : !!findExtraPawn(stageState, who)?.sit;
      showToast(`${pawnDisplayName(who)} ${sitting ? '앉기' : '서기'}`);
    }

    function keyFacePawnFront() {
      const who = getSelectedPawnWhoForKey('정면 보기');
      if (!who) return;
      setPawnBodyFacing(who, 0);
      showToast(`${pawnDisplayName(who)} 몸 방향 정면 (0°)`);
    }

    // Shift+Tab: the Tab cycle backwards
    function cycleSelectedActorBack() {
      const list = listSelectableActors(stageState);
      const cur = list.indexOf(editorState.selectedActorId);
      const prev = cur === -1 ? list[list.length - 1] : (cur > 0 ? list[cur - 1] : null);
      setSelectedActor(prev);
      showToast(prev ? `[${getSelectableActorLabel(stageState, prev)}] 선택 · 방향키로 이동` : '선택 해제 · 방향키 = 카메라 시점 조종');
    }

    function toggleAppFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => showToast('전체 화면을 열 수 없습니다.'));
    }

    function handleRightClickAdvance(e) {
      if (suppressNextContextMenu) {
        suppressNextContextMenu = false;
        e.preventDefault();
        return false;
      }
      if (e.target.closest('#ui-right-deck, #ui-bottom-footer, #ui-top-bar, #ui-minimap, #magic-sheet-modal')) return true;
      if (!['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        e.preventDefault();
        stepSlide(1);
        return false;
      }
      return true;
    }

    // Typing fields and open modals swallow every stage shortcut
    function isTypingTarget(el) {
      if (!el) return false;
      return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
    }

    function isAnyModalOpen() {
      const modal = document.getElementById('magic-sheet-modal');
      return !!(modal && !modal.classList.contains('hidden'));
    }

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(document.activeElement)) return;
      if (isAnyModalOpen()) {
        if (e.code === 'Escape') closeMagicSheetModal();
        return;
      }
      // physical key for letters → shortcuts also work while the Korean IME (한/영) is on
      const k = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) performRedo();
        else performUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        performRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'd') {
        e.preventDefault();                 // not the browser bookmark
        duplicateSlideAsNextCut();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        // lighting: Ctrl+↑↓ brightness ±10 (Shift ±1) · Ctrl+←→ beam size · Ctrl+Shift+C/V light look
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); keyNudgeLightIntensity((e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 1 : 10)); return; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keyNudgeLightSpread((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.05 : 0.15)); return; }
        if (k === 'c' && e.shiftKey) { e.preventDefault(); copySelectedFixtureLook(); return; }
        if (k === 'v' && e.shiftKey) { e.preventDefault(); pasteLookToSelectedFixture(); return; }
        // basic editing: copy / cut / paste · save / save as / open
        if (k === 'c' && !e.shiftKey) { e.preventDefault(); copySelectionToClipboard(); return; }
        if (k === 'x' && !e.shiftKey) { e.preventDefault(); cutSelectionToClipboard(); return; }
        if (k === 'v' && !e.shiftKey) { e.preventDefault(); pasteFromClipboard(); return; }
        if (k === 's') { e.preventDefault(); if (e.shiftKey) saveProjectToFolder(); else quickSaveProject(); return; }
        if (k === 'o' && !e.shiftKey) { e.preventDefault(); openProjectFromFolder(); return; }
      }
      if (e.ctrlKey || e.metaKey) return;   // leave browser shortcuts alone

      if ((e.key === 'Delete' || e.key === 'Backspace') && e.shiftKey) { e.preventDefault(); keyDeleteSelectedLight(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelectedStageItem(); return; }
      // Shift+1…6: the 6 recent expressions (same order as the selection HUD buttons)
      if (e.shiftKey && /^Digit[1-6]$/.test(e.code)) {
        e.preventDefault();
        keySetPawnEmotion(captureSettings.recentEmotions[Number(e.code.slice(5)) - 1]);
        return;
      }
      if (e.code === 'Semicolon') { e.preventDefault(); keyStepPawnEmotion(-1); return; }
      if (e.code === 'Quote') { e.preventDefault(); keyStepPawnEmotion(1); return; }
      if (e.code === 'Backquote') { e.preventDefault(); keySetPawnEmotion('neutral'); return; }
      if (e.code === 'Slash' && !e.shiftKey) { e.preventDefault(); keyFacePawnFront(); return; }
      if (e.key === 'Home') { e.preventDefault(); goToSlide(0, true); return; }
      if (e.key === 'End') { e.preventDefault(); goToSlide(slides.length - 1, true); return; }
      if (e.key === 'F1' || e.key === '?') { e.preventDefault(); if (typeof toggleNavShortcutCard === 'function') toggleNavShortcutCard(); return; }

      // ---- Arrow keys: camera mode / actor nudge mode / Shift = pan ----
      const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (arrow) {
        e.preventDefault();
        if (e.shiftKey) { nudgeCameraPan(arrow[0] * 35, -arrow[1] * 35); return; }   // same direction as a pan drag
        if (editorState.selectedActorId) { nudgeSelectedActor(arrow[0], arrow[1], e.altKey); return; }
        nudgeCameraOrbit(arrow[0] * 5, arrow[1] * 3.5);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        // Space is also the "hold to pan" modifier: the reset fires on key-up only if no pan drag happened
        if (!e.repeat) { spaceKeyHeld = true; spacePanUsed = false; }
        return;
      }

      if (e.key === 'Tab') { e.preventDefault(); if (e.shiftKey) cycleSelectedActorBack(); else cycleSelectedActor(); return; }

      if (e.code === 'Escape') {
        // open popups first (shortcut card, project picker, magic sheet); only then the selection
        if (typeof closeOpenPopups === 'function' && closeOpenPopups()) return;
        if (isAutoCuePlaying) stopAutoCuePlay();
        if (editorState.selectedActorId) setSelectedActor(null);
        return;
      }

      if (e.key === '[' || e.key === 'PageUp') { e.preventDefault(); stepSlide(-1); return; }
      if (e.key === ']' || e.key === 'PageDown') { e.preventDefault(); stepSlide(1); return; }
      if (e.key === '=' || e.key === '+') { e.preventDefault(); nudgeCameraZoom(0.12); return; }
      if (e.key === '-' || e.key === '_') { e.preventDefault(); nudgeCameraZoom(-0.12); return; }
      if (e.key === '0') { resetCameraView(); return; }
      // , / . (< / >): rotate the selected pawn's body −45° / +45°
      if (e.key === ',' || e.key === '<') { e.preventDefault(); rotateSelectedActorFacing(-45); return; }
      if (e.key === '.' || e.key === '>') { e.preventDefault(); rotateSelectedActorFacing(45); return; }

      if (k === 'g') toggleGridSnap();
      else if (k === 'v') setCameraFrame('full');
      else if (k === 'r') setCameraFrame('backstage');
      else if (k === 't') setCameraFrame('side');
      else if (k === 'q') setCameraFrame('zoomA');
      else if (k === 'e') setCameraFrame('zoomB');
      else if (k === 'b') { if (e.shiftKey) blackoutAllFixtures(); else toggleWhiteVsBlackoutMode(); }
      // lighting (selected channel)
      else if (k === 'j') keyStepLight(-1);
      else if (k === 'k') keyStepLight(1);
      else if (k === 'l') keyToggleLightOn();
      else if (k === 's') keyToggleLightSolo();
      else if (k === 'm') keyToggleLightMute();
      else if (k === 'x') keyCycleLightFx();
      else if (k === 'n') { if (!e.repeat) { addNewFixture(); lastEditFocus = 'light'; } }
      else if (k === 'd') { if (!e.repeat) { duplicateSelectedFixture(e.shiftKey); lastEditFocus = 'light'; } }
      // characters (selected pawn)
      else if (k === 'a') keyTogglePawnSit();
      else if (k === 'i') toggleStageClimaxInvert();
      else if (k === 'h') toggleCleanMode();
      else if (k === 'p') { if (!e.repeat) { if (e.shiftKey) exportAllSlidesPNG(); else exportCurrentCutPNG(); } }
      else if (k === 'f') { if (!e.repeat) toggleAppFullscreen(); }
      else if (['1','2','3','4','5','6','7','8','9'].includes(k)) goToSlide(parseInt(k, 10) - 1, true);
    });

    window.addEventListener('keyup', (e) => {
      if (e.code !== 'Space') return;
      const wasHeld = spaceKeyHeld;
      spaceKeyHeld = false;
      if (!wasHeld || spacePanUsed || isTypingTarget(document.activeElement) || isAnyModalOpen()) return;
      if (!editorState.selectedActorId) resetCameraView();
    });

    window.addEventListener('blur', () => { spaceKeyHeld = false; });

    window.onload = async () => {
      initStagePointerInteractions();
      if (typeof ensureNavHud === 'function') ensureNavHud();
      loadFooterMinimizedPref();
      initMobileLayout();
      registerAppServiceWorker();
      // Local folder backend (server/local_server.ps1). Any failure → the browser-storage app as before.
      try { if (typeof initLocalFsBackend === 'function') await initLocalFsBackend(); } catch (e) { window.USE_LOCAL_FS = false; }
      try { await initBigStore(); } catch (e) {}
      loadDeck();
      goToSlide(currentSlideIdx, false);
      requestAnimationFrame(startAnimationLoop);
      // Props without a baked sticker rim (older entries, images dropped into assets/) are processed in the background
      if (typeof bakeMissingPropStickers === 'function') {
        bakeMissingPropStickers(false).then(n => { if (n) { renderDecorPanel(true); renderDioramaStage(); } }).catch(() => {});
      }
    };
