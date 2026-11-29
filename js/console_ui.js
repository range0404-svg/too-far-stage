 // ============================================================================
    // 6. SUBMASTERS, GROUP CHASE, CONSOLE MANAGER, RIGGING & AUTO AREA ENGINE
    // ============================================================================
    function renderSubmastersGrid() {
      const grid = document.getElementById('submasters-grid');
      if (!grid) return;
      const subs = ensureSubmasters(stageState);
      grid.innerHTML = subs.map((sub, sIdx) => {
        const recCount = Object.keys(sub.levels || {}).length;
        return `
          <div class="p-1.5 rounded-xl bg-white border border-stone-800 space-y-1 text-center">
            <div class="flex items-center justify-between gap-0.5">
              <span class="font-black text-[9.5px] text-indigo-950">${escHtml(sub.name)}</span>
              <span class="font-mono-tech font-bold text-[9px] text-stone-700">${sub.level || 0}%</span>
            </div>
            <input type="range" min="0" max="100" step="5" value="${sub.level || 0}" oninput="onSubmasterFaderChange(${sIdx}, this.value)" />
            <div class="grid grid-cols-2 gap-0.5 text-[8.5px]">
              <button onclick="recordSubmaster(${sIdx})" class="paper-btn py-0.5 rounded font-black ${recCount > 0 ? 'bg-amber-200' : 'bg-stone-100'}" title="현재 켜진 조명 밝기를 이 서브마스터에 기억">💾기억</button>
              <button onpointerdown="setSubmasterFlash(${sIdx}, true); try { this.setPointerCapture(event.pointerId); } catch (e) {}" onpointerup="setSubmasterFlash(${sIdx}, false)" onpointercancel="setSubmasterFlash(${sIdx}, false)" onlostpointercapture="setSubmasterFlash(${sIdx}, false)" oncontextmenu="return false"
                class="paper-btn py-0.5 rounded font-black bg-indigo-100 active:bg-amber-300 touch-none select-none" title="누르는 동안 100% 플래시 점등 (마우스·손가락)">⚡Flash</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function recordSubmaster(sIdx) {
      playTriggerSound('click');
      const subs = ensureSubmasters(stageState);
      const sub = subs[sIdx];
      if (!sub) return;
      const map = {};
      (stageState.lights || []).forEach(f => {
        if (f.on && !f.muted && (f.intensity ?? 90) > 0) {
          map[f.id] = f.intensity ?? 90;
        }
      });
      sub.levels = map;
      sub.level = 100;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`💾 [${sub.name}]에 활성 ${Object.keys(map).length}채널 룩을 기억시켰습니다.`);
    }

    function onSubmasterFaderChange(sIdx, val) {
      const subs = ensureSubmasters(stageState);
      if (subs[sIdx]) {
        subs[sIdx].level = parseInt(val, 10) || 0;
        if (subs[sIdx].level > 0 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
        commitStageChanges();
      }
    }

    function setSubmasterFlash(sIdx, isDown) {
      const subs = ensureSubmasters(stageState);
      if (subs[sIdx] && subs[sIdx].flash !== isDown) {
        subs[sIdx].flash = isDown;
        if (isDown && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
        renderDioramaStage();
      }
    }

    function setGroupChaseMode(gid, mode) {
      playTriggerSound('click');
      const groups = ensureConsoleGroups(stageState);
      const grp = groups.find(g => g.id === gid);
      if (!grp) return;
      grp.chaseMode = mode;
      if (mode !== 'none' && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`🎹 [${grp.name}] 시퀀서: ${CHASE_LABELS[mode] || mode}`);
    }

    function setGroupChaseSpeed(gid, val) {
      const groups = ensureConsoleGroups(stageState);
      const grp = groups.find(g => g.id === gid);
      if (grp) {
        grp.chaseSpeed = parseFloat(val) || 1.2;
        commitStageChanges();
      }
    }

    function renderAdvancedGroupChaseList() {
      const container = document.getElementById('advanced-group-chase-list');
      if (!container) return;
      const groups = ensureConsoleGroups(stageState);
      container.innerHTML = groups.map(grp => {
        const cMode = grp.chaseMode || 'none';
        const cSpeed = Number(grp.chaseSpeed) || 1.2;
        const memberCount = (stageState.lights || []).filter(f => f.groupId === grp.id).length;
        return `
          <div class="p-2 rounded-xl bg-white border border-stone-800 space-y-1">
            <div class="flex items-center justify-between gap-1">
              <span class="font-black text-[10px] text-stone-900 truncate">${escHtml(grp.name)} (${memberCount}ch)</span>
              <select onchange="setGroupChaseMode('${grp.id}', this.value)"
                class="px-1.5 py-0.5 rounded border border-stone-800 font-black text-[9.5px] ${cMode !== 'none' ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-900'}">
                <option value="none" ${cMode === 'none' ? 'selected' : ''}>⏹️ 정지</option>
                <option value="seq" ${cMode === 'seq' ? 'selected' : ''}>🌊 파도(L→R)</option>
                <option value="center" ${cMode === 'center' ? 'selected' : ''}>💥 중앙확산</option>
                <option value="oddeven" ${cMode === 'oddeven' ? 'selected' : ''}>⚡ 홀짝교차</option>
                <option value="random" ${cMode === 'random' ? 'selected' : ''}>✨ 랜덤반짝</option>
              </select>
            </div>
            <div class="flex items-center gap-1.5 text-[9.5px] font-bold text-stone-700">
              <span class="shrink-0">속도</span>
              <input type="range" min="0.4" max="3.0" step="0.2" value="${cSpeed}" oninput="setGroupChaseSpeed('${grp.id}', this.value)" />
              <span class="font-mono-tech font-black w-8 text-right">${cSpeed.toFixed(1)}x</span>
            </div>
          </div>
        `;
      }).join('');
    }

    function syncPracticalFromAdvanced() {
      playTriggerSound('click');
      stageState.practicalLampOn = !!document.getElementById('chk-prac-lamp-adv')?.checked;
      stageState.practicalLanternOn = !!document.getElementById('chk-prac-lantern-adv')?.checked;
      stageState.practicalNeonOn = !!document.getElementById('chk-prac-neon-adv')?.checked;
      stageState.neonColor = document.getElementById('color-prac-neon-adv')?.value || '#f43f5e';
      if ((stageState.practicalLampOn || stageState.practicalLanternOn || stageState.practicalNeonOn) && (stageState.ambient ?? 100) >= 80) {
        stageState.ambient = 14;
      }
      commitStageChanges();
    }

    function switchLightSubTab(subTab) {
      lightSubTab = ['manager', 'inspector', 'advanced'].includes(subTab) ? subTab : 'manager';
      ['manager', 'inspector', 'advanced'].forEach(tabKey => {
        const btn = document.getElementById(`subtab-btn-${tabKey}`);
        if (btn) {
          btn.classList.toggle('active', lightSubTab === tabKey);
          btn.classList.toggle('bg-white', lightSubTab !== tabKey);
        }
        document.getElementById(`lights-subview-${tabKey}`)?.classList.toggle('hidden', lightSubTab !== tabKey);
      });
      syncUIFromState();
    }

    function openFixtureInspector(idx) {
      selectFixture(idx);
      const fix = stageState.lights[idx];
      if (fix && (fix.type === 'follow_spot' || fix.type === 'led_bar')) {
        switchLightSubTab('advanced');
      } else {
        switchLightSubTab('inspector');
      }
    }

    function stepSelectedFixture(delta) {
      ensureLightsArray(stageState);
      const len = stageState.lights.length;
      if (len === 0) return;
      const next = (selectedLightIdx + delta + len) % len;
      selectFixture(next);
    }

    function toggleStageEnvCollapse() {
      isStageEnvCollapsed = !isStageEnvCollapsed;
      document.getElementById('stage-env-body')?.classList.toggle('hidden', isStageEnvCollapsed);
      const arrow = document.getElementById('lbl-env-collapse-arrow');
      if (arrow) arrow.textContent = isStageEnvCollapsed ? '▶' : '▼';
    }

    function toggleAutoAreaCollapse() {
      isAutoAreaCollapsed = !isAutoAreaCollapsed;
      document.getElementById('auto-area-body')?.classList.toggle('hidden', isAutoAreaCollapsed);
      const arrow = document.getElementById('lbl-area-collapse-arrow');
      if (arrow) arrow.textContent = isAutoAreaCollapsed ? '▶' : '▼';
    }

    function toggleSmartCleanupMenu() {
      const menu = document.getElementById('smart-cleanup-menu');
      if (!menu) return;
      menu.classList.toggle('hidden');
      updateSmartCleanupCounts();
    }

    function updateSmartCleanupCounts() {
      ensureLightsArray(stageState);
      const areaCnt = stageState.lights.filter(f => !!f.areaCode).length;
      const offCnt = stageState.lights.filter(f => !f.on || !!f.muted).length;
      const aEl = document.getElementById('lbl-cleanup-area-cnt');
      const oEl = document.getElementById('lbl-cleanup-off-cnt');
      if (aEl) aEl.textContent = `${areaCnt}ch`;
      if (oEl) oEl.textContent = `${offCnt}ch`;
    }

    function ensureAtLeastOneFixture() {
      if (!Array.isArray(stageState.lights) || stageState.lights.length === 0) {
        stageState.lights = [createDefaultSingleFixture(1)];
        selectedLightIdx = 0;
        return true;
      }
      selectedLightIdx = Math.max(0, Math.min(selectedLightIdx, stageState.lights.length - 1));
      return false;
    }

    function deleteAllAreaFixtures() {
      ensureLightsArray(stageState);
      const before = stageState.lights.length;
      const remaining = stageState.lights.filter(f => !f.areaCode);
      const deletedCount = before - remaining.length;
      if (deletedCount === 0) {
        showToast('삭제할 오토 에어리어 조명이 없습니다.');
        return;
      }
      playTriggerSound('blackout');
      stageState.lights = remaining;
      soloAreaCode = null;
      selectedFixtureIds.clear();
      const recreated = ensureAtLeastOneFixture();
      document.getElementById('smart-cleanup-menu')?.classList.add('hidden');
      commitStageChanges();
      showToast(`🧹 에어리어 조명 ${deletedCount}채널 일괄 삭제 완료!${recreated ? ' (기본 1채널 자동 유지)' : ''}`);
    }

    function deleteAllOffFixtures() {
      ensureLightsArray(stageState);
      const before = stageState.lights.length;
      const remaining = stageState.lights.filter(f => f.on && !f.muted);
      const deletedCount = before - remaining.length;
      if (deletedCount === 0) {
        showToast('삭제할 소등(OFF/Mute) 채널이 없습니다.');
        return;
      }
      playTriggerSound('blackout');
      stageState.lights = remaining;
      selectedFixtureIds.clear();
      const recreated = ensureAtLeastOneFixture();
      document.getElementById('smart-cleanup-menu')?.classList.add('hidden');
      commitStageChanges();
      showToast(`🧹 소등된 채널 ${deletedCount}개 일괄 삭제 완료!${recreated ? ' (기본 1채널 자동 유지)' : ''}`);
    }

    function resetAllFixturesToOne() {
      playTriggerSound('blackout');
      stageState.lights = [createDefaultSingleFixture(1)];
      selectedLightIdx = 0;
      soloLightId = null;
      soloAreaCode = null;
      selectedFixtureIds.clear();
      document.getElementById('smart-cleanup-menu')?.classList.add('hidden');
      commitStageChanges();
      showToast('🗑️ 모든 채널이 초기화되고 [Ch.1 주조명] 1대만 남겼습니다.');
    }

    function setChannelViewMode(mode) {
      channelViewMode = mode === 'grid' ? 'grid' : 'list';
      document.getElementById('view-btn-list')?.classList.toggle('active', channelViewMode === 'list');
      document.getElementById('view-btn-list')?.classList.toggle('bg-white', channelViewMode !== 'list');
      document.getElementById('view-btn-grid')?.classList.toggle('active', channelViewMode === 'grid');
      document.getElementById('view-btn-grid')?.classList.toggle('bg-white', channelViewMode !== 'grid');
      renderFixtureInventoryChips();
    }

    function onChannelSearchInput(val) {
      channelSearchQuery = (val || '').trim().toLowerCase();
      document.getElementById('btn-clear-search')?.classList.toggle('hidden', !channelSearchQuery);
      renderFixtureInventoryChips();
    }

    function clearChannelSearch() {
      channelSearchQuery = '';
      const inp = document.getElementById('input-channel-search');
      if (inp) inp.value = '';
      document.getElementById('btn-clear-search')?.classList.add('hidden');
      renderFixtureInventoryChips();
    }

    function setChannelFilterType(ft) {
      channelFilterType = ft || 'all';
      ['all', 'on', 'conv', 'moving', 'area'].forEach(k => {
        const el = document.getElementById(`filter-pill-${k}`);
        if (el) {
          el.classList.toggle('active', channelFilterType === k);
          el.classList.toggle('bg-white', channelFilterType !== k);
        }
      });
      renderFixtureInventoryChips();
    }

    function doesFixtureMatchFilter(fix, idx) {
      if (channelFilterType === 'on' && (!fix.on || fix.muted)) return false;
      if (channelFilterType === 'conv' && (isMovingFixture(fix) || fix.type === 'led_bar' || fix.type === 'follow_spot')) return false;
      if (channelFilterType === 'moving' && !isMovingFixture(fix)) return false;
      if (channelFilterType === 'area' && !fix.areaCode) return false;

      if (channelSearchQuery) {
        const nameStr = (fix.name || `Ch.${idx + 1}`).toLowerCase();
        const coordStr = (fix.coord || '').toLowerCase();
        const areaStr = (fix.areaCode || '').toLowerCase();
        if (!nameStr.includes(channelSearchQuery) && !coordStr.includes(channelSearchQuery) && !areaStr.includes(channelSearchQuery)) {
          return false;
        }
      }
      return true;
    }

    function getFilteredFixturesList() {
      ensureLightsArray(stageState);
      const res = [];
      stageState.lights.forEach((fix, idx) => {
        if (doesFixtureMatchFilter(fix, idx)) res.push({ fix, idx });
      });
      return res;
    }

    function toggleFixtureSelection(fixId, idx, event) {
      if (event) event.stopPropagation();
      const filtered = getFilteredFixturesList();

      if (event && event.shiftKey && lastCheckedFixIdx !== null) {
        const posA = filtered.findIndex(item => item.idx === lastCheckedFixIdx);
        const posB = filtered.findIndex(item => item.idx === idx);
        if (posA !== -1 && posB !== -1) {
          const start = Math.min(posA, posB);
          const end = Math.max(posA, posB);
          const targetState = !selectedFixtureIds.has(fixId);
          for (let i = start; i <= end; i++) {
            if (targetState) selectedFixtureIds.add(filtered[i].fix.id);
            else selectedFixtureIds.delete(filtered[i].fix.id);
          }
          lastCheckedFixIdx = idx;
          renderFixtureInventoryChips();
          return;
        }
      }

      if (selectedFixtureIds.has(fixId)) selectedFixtureIds.delete(fixId);
      else selectedFixtureIds.add(fixId);
      lastCheckedFixIdx = idx;
      renderFixtureInventoryChips();
    }

    function toggleGroupSelectionById(gid, checked) {
      const filtered = getFilteredFixturesList();
      filtered.forEach(({ fix }) => {
        if (fix.groupId === gid) {
          if (checked) selectedFixtureIds.add(fix.id);
          else selectedFixtureIds.delete(fix.id);
        }
      });
      renderFixtureInventoryChips();
    }

    function toggleSelectAllFiltered(checked) {
      const filtered = getFilteredFixturesList();
      filtered.forEach(({ fix }) => {
        if (checked) selectedFixtureIds.add(fix.id);
        else selectedFixtureIds.delete(fix.id);
      });
      renderFixtureInventoryChips();
    }

    function clearFixtureSelection() {
      selectedFixtureIds.clear();
      lastCheckedFixIdx = null;
      renderFixtureInventoryChips();
    }

    function batchDeleteSelectedFixtures() {
      if (selectedFixtureIds.size === 0) return;
      ensureLightsArray(stageState);
      const delCount = selectedFixtureIds.size;
      playTriggerSound('blackout');
      stageState.lights = stageState.lights.filter(f => !selectedFixtureIds.has(f.id));
      if (soloLightId && selectedFixtureIds.has(soloLightId)) soloLightId = null;
      selectedFixtureIds.clear();
      lastCheckedFixIdx = null;
      const recreated = ensureAtLeastOneFixture();
      commitStageChanges();
      showToast(`🗑️ 선택한 조명 ${delCount}채널 일괄 삭제 완료!${recreated ? ' (기본 1채널 유지)' : ''}`);
    }

    function batchSetPowerSelected(turnOn) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          f.on = turnOn;
          f.muted = false;
          cnt++;
        }
      });
      if (turnOn && cnt > 0 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`💡 선택된 ${cnt}개 채널 일괄 ${turnOn ? '점등(ON)' : '소등(OFF)'}`);
    }

    function batchMoveSelectedToGroup(gid) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      const targetGid = gid === '__UNGROUPED__' ? '' : gid;
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          f.groupId = targetGid;
          cnt++;
        }
      });
      if (targetGid) collapsedGroupIds[targetGid] = false;
      commitStageChanges();
      showToast(`📁 선택된 ${cnt}개 채널을 그룹으로 이동했습니다.`);
    }

    function batchSetDimmerSelected(val) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          f.intensity = val;
          if (val > 0) f.on = true;
          cnt++;
        }
      });
      if (val > 0 && cnt > 0 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`🎚️ 선택된 ${cnt}개 채널 밝기를 ${val}%로 맞췄습니다.`);
    }

    function batchAdjustSpreadSelected(delta) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          const cur = Number(f.spread) || 2.4;
          f.spread = Number(Math.max(0.8, Math.min(5.4, cur + delta)).toFixed(2));
          cnt++;
        }
      });
      commitStageChanges();
      showToast(`⭕ 선택된 ${cnt}개 채널의 빔 지름을 ${delta > 0 ? `+${delta}m` : `${delta}m`} 조절했습니다.`);
    }

    function batchSetColorSelected(hex, label = null) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          f.color = hex;
          f.gelLabel = label || hex;
          cnt++;
        }
      });
      commitStageChanges();
      showToast(`🎨 선택된 ${cnt}개 채널의 색상을 일괄 변경했습니다.`);
    }

    function batchSetFxSelected(fx) {
      if (selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          f.fxType = fx;
          sanitizeFixtureProperties(f);
          cnt++;
        }
      });
      if (fx !== 'none' && cnt > 0 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`💓 선택된 ${cnt}개 채널에 FX [${FX_LABELS[fx] || fx}] 일괄 적용.`);
    }

    function mirrorCoordHorizontally(coordStr) {
      if (!coordStr) return coordStr;
      if (coordStr.startsWith('SL')) return 'SR' + coordStr.slice(2);
      if (coordStr.startsWith('SR')) return 'SL' + coordStr.slice(2);
      const dashIdx = coordStr.indexOf('-');
      if (dashIdx === -1) return coordStr;
      const rowKey = coordStr.slice(0, dashIdx);
      const colKey = coordStr.slice(dashIdx + 1);
      if (colKey.startsWith('L')) return `${rowKey}-R${colKey.slice(1)}`;
      if (colKey.startsWith('R')) return `${rowKey}-L${colKey.slice(1)}`;
      return coordStr;
    }

    function duplicateSelectedFixture(mirrorLR = false) {
      ensureLightsArray(stageState);
      const src = stageState.lights[selectedLightIdx];
      if (!src) return;
      playTriggerSound('click');
      const clone = JSON.parse(JSON.stringify(src));
      clone.id = 'L' + Date.now();
      delete clone.areaCode;
      delete clone.areaRole;
      const nextNum = stageState.lights.length + 1;
      if (mirrorLR) {
        clone.coord = mirrorCoordHorizontally(src.coord);
        clone.name = `Ch.${nextNum} ${(src.name || '').replace(/^Ch\.\d+\s*/, '')} (대칭)`.trim();
        if (clone.target === 'A') clone.target = 'B';
        else if (clone.target === 'B') clone.target = 'A';
        else if (clone.target === 'free' && typeof clone.focusX === 'number') clone.focusX = Number((-clone.focusX).toFixed(2));
      } else {
        clone.name = `Ch.${nextNum} ${(src.name || '').replace(/^Ch\.\d+\s*/, '')} (복제)`.trim();
      }
      stageState.lights.push(clone);
      selectedLightIdx = stageState.lights.length - 1;
      commitStageChanges();
      showToast(mirrorLR ? `🪞 좌우 대칭 바텐 [${clone.coord}]에 복제되었습니다.` : `📋 [${clone.name}] 복제 완료.`);
    }

    function copySelectedFixtureLook() {
      const src = stageState.lights[selectedLightIdx];
      if (!src) return;
      playTriggerSound('click');
      copiedLookProps = {
        color: src.color,
        gelLabel: src.gelLabel,
        color2: src.color2,
        colorPumpMode: src.colorPumpMode,
        intensity: src.intensity,
        spread: src.spread,
        gobo: src.gobo,
        focus: src.focus,
        prism: src.prism,
        frost: src.frost,
        fxType: src.fxType,
        fxSpeed: src.fxSpeed,
        fxAmp: src.fxAmp,
        fxPhase: src.fxPhase
      };
      syncUIFromState();
      showToast(`🎨 [${src.name}]의 룩(색·밝기·고보·FX)이 복사되었습니다.`);
    }

    function applyCopiedLookToFixture(targetFix) {
      if (!copiedLookProps || !targetFix) return;
      targetFix.color = copiedLookProps.color;
      targetFix.gelLabel = copiedLookProps.gelLabel;
      targetFix.color2 = copiedLookProps.color2;
      targetFix.colorPumpMode = copiedLookProps.colorPumpMode;
      targetFix.intensity = copiedLookProps.intensity;
      targetFix.spread = copiedLookProps.spread;
      targetFix.gobo = copiedLookProps.gobo;
      targetFix.focus = copiedLookProps.focus;
      targetFix.prism = copiedLookProps.prism;
      targetFix.frost = copiedLookProps.frost;
      targetFix.fxType = copiedLookProps.fxType;
      targetFix.fxSpeed = copiedLookProps.fxSpeed;
      targetFix.fxAmp = copiedLookProps.fxAmp;
      targetFix.fxPhase = copiedLookProps.fxPhase;
      sanitizeFixtureProperties(targetFix);
    }

    function pasteLookToSelectedFixture() {
      if (!copiedLookProps) {
        showToast('먼저 [🎨 룩복사] 버튼으로 다른 조명의 속성을 복사하세요.');
        return;
      }
      const dst = stageState.lights[selectedLightIdx];
      if (!dst) return;
      playTriggerSound('click');
      applyCopiedLookToFixture(dst);
      commitStageChanges();
      showToast(`📥 [${dst.name}]에 복사한 조명 룩을 적용했습니다.`);
    }

    function batchPasteLookToSelected() {
      if (!copiedLookProps || selectedFixtureIds.size === 0) return;
      playTriggerSound('click');
      let cnt = 0;
      stageState.lights.forEach(f => {
        if (selectedFixtureIds.has(f.id)) {
          applyCopiedLookToFixture(f);
          cnt++;
        }
      });
      commitStageChanges();
      showToast(`🎨 선택된 ${cnt}개 채널에 복사한 조명 룩을 일괄 적용했습니다.`);
    }

    function setAreaGridMode(mode) {
      playTriggerSound('click');
      stageState.areaGridMode = mode === '3x3' ? '3x3' : '4x3';
      stageState.areaCustomSpread = null;
      commitStageChanges();
      const dims = getStageHalfDims(stageState);
      const cols = stageState.areaGridMode === '4x3' ? 4 : 3;
      showToast(`📐 오토 에어리어 분할 전환: ${stageState.areaGridMode.toUpperCase()} (구역당 ${(dims.width / cols).toFixed(1)}×${(dims.depth / 3).toFixed(1)}m)`);
    }

    function setAreaSizePreset(mult) {
      playTriggerSound('click');
      stageState.areaScaleMult = mult;
      stageState.areaCustomSpread = null;
      const count = recalculateExistingAreasToCurrentRigging(true);
      commitStageChanges();
      const label = mult === 0.75 ? '🎯 타이트(0.75x)' : mult === 1.25 ? '🌊 오버랩(1.25x)' : '📐 표준(1.0x)';
      showToast(`⭕ 구역 조명 크기: ${label}${count > 0 ? ` · ${count}채널 실시간 적용` : ''}`);
    }

    function onAreaSpreadSliderChange(val) {
      const numVal = parseFloat(val);
      if (isNaN(numVal)) return;
      stageState.areaCustomSpread = numVal;
      const backSpread = Number(Math.max(1.1, numVal * 0.88).toFixed(2));
      (stageState.lights || []).forEach(f => {
        if (f.areaCode) {
          f.spread = f.areaRole === 'back' ? backSpread : numVal;
        }
      });
      commitStageChanges();
    }

    function toggleAutoTrackActors(checked) {
      playTriggerSound('click');
      stageState.autoTrackActors = !!checked;
      if (stageState.autoTrackActors) {
        lightActorAreasOnly();
      } else {
        commitStageChanges();
        showToast('🔄 배우 이동 자동 추적이 해제되었습니다.');
      }
    }

    function applyStageDimensions(newWidth, newDepth, label = null) {
      const s = stageState;
      const rig = ensureRigging(s);
      const oldW = s.stageWidth || DEFAULT_STAGE_W;

      const w = Number(Math.max(6.0, Math.min(18.0, newWidth)).toFixed(1));
      const d = Number(Math.max(4.0, Math.min(14.0, newDepth)).toFixed(1));
      s.stageWidth = w;
      s.stageDepth = d;
      s.areaGridMode = w >= 9.6 ? '4x3' : '3x3';

      const wRatio = w / oldW;
      rig.battenCols.forEach(c => {
        c.x = Number((c.x * wRatio).toFixed(2));
      });

      const maxX = w / 2 - 0.35;
      s.ax = Number(Math.max(-maxX, Math.min(maxX, (s.ax ?? -1.5) * wRatio)).toFixed(2));
      s.bx = Number(Math.max(-maxX, Math.min(maxX, (s.bx ?? 1.5) * wRatio)).toFixed(2));
      if (s.cx !== undefined) s.cx = Number(Math.max(-maxX, Math.min(maxX, s.cx * wRatio)).toFixed(2));
      if (s.dx !== undefined) s.dx = Number(Math.max(-maxX, Math.min(maxX, s.dx * wRatio)).toFixed(2));
      (s.extraPawns || []).forEach(p => {
        p.x = Number(Math.max(-maxX, Math.min(maxX, (p.x ?? 0) * wRatio)).toFixed(2));
      });

      const areaCount = recalculateExistingAreasToCurrentRigging(true);

      commitStageChanges();
      const numCols = s.areaGridMode === '4x3' ? 4 : 3;
      const cellW = (w / numCols).toFixed(1);
      const cellD = (d / 3).toFixed(1);
      const prefix = label ? `🏛️ [${label}] ` : '📏 무대 규격 ';
      showToast(`${prefix}${w}m × ${d}m (${s.areaGridMode} 구역당 ${cellW}×${cellD}m)${areaCount > 0 ? ` · 에어리어 ${areaCount}ch 자동 연동` : ''}`);
    }

    function applyStageSizePreset(w, d, label) {
      playTriggerSound('click');
      applyStageDimensions(w, d, label);
    }

    function onStageDimensionsSliderChange() {
      const w = parseFloat(document.getElementById('slider-stage-width').value) || DEFAULT_STAGE_W;
      const d = parseFloat(document.getElementById('slider-stage-depth').value) || DEFAULT_STAGE_D;
      applyStageDimensions(w, d, null);
    }

    function toggleGroupCollapse(gid) {
      collapsedGroupIds[gid] = !collapsedGroupIds[gid];
      renderFixtureInventoryChips();
    }

    function createNewConsoleGroup() {
      playTriggerSound('click');
      const groups = ensureConsoleGroups(stageState);
      const nextNum = groups.length + 1;
      const newId = 'G' + Date.now().toString().slice(-4);
      groups.push({ id: newId, name: `G${nextNum}. 새 그룹`, master: 100, chaseMode: 'none', chaseSpeed: 1.2 });
      activeGroupId = newId;
      collapsedGroupIds[newId] = false;
      commitStageChanges();
      showToast(`🔗 채널 목록에 [G${nextNum}. 새 그룹] 폴더가 생성되었습니다.`);
    }

    function renameConsoleGroupById(gid, newName) {
      const groups = ensureConsoleGroups(stageState);
      const grp = groups.find(g => g.id === gid);
      const val = (newName || '').trim();
      if (grp && val) {
        grp.name = val;
        commitStageChanges();
      }
    }

    function ungroupOnlyById(gid) {
      const groups = ensureConsoleGroups(stageState);
      if (groups.length <= 1) {
        showToast('최소 1개의 기본 그룹은 유지되어야 합니다.');
        return;
      }
      const idx = groups.findIndex(g => g.id === gid);
      if (idx === -1) return;
      const removed = groups.splice(idx, 1)[0];
      (stageState.lights || []).forEach(f => {
        if (f.groupId === gid) f.groupId = '';
      });
      if (activeGroupId === gid) activeGroupId = groups[0].id;
      playTriggerSound('click');
      commitStageChanges();
      showToast(`📂 [${removed.name}] 폴더만 해제했습니다. (소속 조명은 미분류로 유지)`);
    }

    function deleteGroupAndFixturesById(gid) {
      const groups = ensureConsoleGroups(stageState);
      const idx = groups.findIndex(g => g.id === gid);
      if (idx === -1) return;
      const grpName = groups[idx].name;
      const memberCount = (stageState.lights || []).filter(f => f.groupId === gid).length;
      playTriggerSound('blackout');
      stageState.lights = (stageState.lights || []).filter(f => f.groupId !== gid);
      if (groups.length > 1) {
        groups.splice(idx, 1);
        if (activeGroupId === gid) activeGroupId = groups[0].id;
      }
      selectedFixtureIds.clear();
      const recreated = ensureAtLeastOneFixture();
      commitStageChanges();
      showToast(`🗑️ [${grpName}] 및 소속 조명 ${memberCount}채널이 일괄 삭제되었습니다.${recreated ? ' (기본 1채널 유지)' : ''}`);
    }

    function onGroupMasterSliderChangeById(gid, val) {
      const groups = ensureConsoleGroups(stageState);
      const grp = groups.find(g => g.id === gid);
      if (grp) {
        grp.master = parseInt(val, 10) || 0;
        commitStageChanges();
      }
    }

    function renameSelectedFixture(newName) {
      const fix = stageState.lights[selectedLightIdx];
      const val = (newName || '').trim();
      if (fix && val) {
        fix.name = val;
        commitStageChanges();
      }
    }

    function assignSelectedFixtureGroup(gid) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.groupId = gid || '';
      if (gid) collapsedGroupIds[gid] = false;
      commitStageChanges();
    }

    function computeAreaProportionalSpread(state = stageState, colsOverride = null) {
      if (state?.areaCustomSpread) {
        return Number(Math.max(1.2, Math.min(4.5, Number(state.areaCustomSpread))).toFixed(2));
      }
      const dims = getStageHalfDims(state);
      const numCols = colsOverride || (getActiveAreaGridMode(state) === '4x3' ? 4 : 3);
      const cellW = dims.width / numCols;
      const cellD = dims.depth / 3;
      const baseSpan = Math.max(cellW, cellD) * 1.05;
      const scaleMult = Number(state?.areaScaleMult) || 1.0;
      return Number(Math.max(1.2, Math.min(4.5, baseSpan * scaleMult)).toFixed(2));
    }

    function findOptimalAreaCoords(fx, fz, rig, state = stageState) {
      const dims = getStageHalfDims(state);
      const cols = rig.battenCols || [];
      const findNearestCol = (targetX) => {
        if (cols.length === 0) return 'C';
        let best = cols[0];
        let minD = Math.abs(cols[0].x - targetX);
        cols.forEach(c => {
          const d = Math.abs(c.x - targetX);
          if (d < minD) { minD = d; best = c; }
        });
        return best.key;
      };

      const offsetX = Math.max(1.2, dims.width * 0.22);
      const warmCol = findNearestCol(fx - offsetX);
      const coolCol = findNearestCol(fx + offsetX);
      const backCol = findNearestCol(fx);

      const hasRow = (k) => (rig.battenRows || []).some(r => r.key === k);
      let frontRow = 'FOH1';
      let backRow = 'B5';
      if (fz < -0.333) {
        frontRow = hasRow('B2') ? 'B2' : 'B1';
        backRow = hasRow('B6') ? 'B6' : 'B5';
      } else if (fz > 0.333) {
        frontRow = hasRow('FOH2') ? 'FOH2' : 'FOH1';
        backRow = hasRow('B3') ? 'B3' : 'B4';
      } else {
        frontRow = hasRow('FOH1') ? 'FOH1' : 'B1';
        backRow = hasRow('B5') ? 'B5' : 'B4';
      }

      return {
        warmCoord: `${frontRow}-${warmCol}`,
        coolCoord: `${frontRow}-${coolCol}`,
        backCoord: `${backRow}-${backCol}`
      };
    }

    function setGroupPowerById(gid, turnOn) {
      playTriggerSound('click');
      ensureLightsArray(stageState);
      soloAreaCode = null;
      let affected = 0;
      stageState.lights.forEach(f => {
        if (f.groupId === gid) {
          f.on = turnOn;
          f.muted = false;
          affected++;
        }
      });
      if (turnOn && affected > 0 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(affected > 0 ? `🔗 그룹 소속 ${affected}대 ${turnOn ? '일괄 점등' : '일괄 소등'}` : '먼저 조명기를 이 그룹으로 이동하세요.');
    }

    function applyGroupGelColorById(gid, hex) {
      ensureLightsArray(stageState);
      stageState.lights.forEach(f => {
        if (f.groupId === gid) f.color = hex;
      });
      commitStageChanges();
    }

    function getZoneCodeAtStagePoint(wx, wzNorm, state = stageState) {
      const dims = getStageHalfDims(state);
      const gridMode = getActiveAreaGridMode(state);
      const numCols = gridMode === '4x3' ? 4 : 3;
      const zones = getAreaZoneDefs(state);
      const normX = Math.max(0, Math.min(0.999, (wx + dims.halfW) / dims.width));
      const colIdx = Math.floor(normX * numCols);
      const rowIdx = wzNorm < -0.333 ? 0 : wzNorm > 0.333 ? 2 : 1;
      return zones[rowIdx * numCols + colIdx]?.code || null;
    }

    function getActorOccupiedAreaCodes(state = stageState) {
      const occupied = new Set();
      const actors = [
        { x: state.ax ?? -1.4, z: state.az ?? 0.25 },
        { x: state.bx ?? 1.4, z: state.bz ?? 0.25 }
      ];
      (state.extraPawns || []).forEach(p => actors.push({ x: p.x ?? 0, z: p.z ?? 0 }));

      actors.forEach(act => {
        const code = getZoneCodeAtStagePoint(act.x, act.z, state);
        if (code) occupied.add(code);
      });
      return occupied;
    }

    function getUsedStageAreaCodes(state = stageState) {
      const used = getActorOccupiedAreaCodes(state);
      if (state.tableOn) {
        const c = getZoneCodeAtStagePoint(state.tableX ?? 0, state.tableZ ?? 0.32, state);
        if (c) used.add(c);
      }
      if (state.chairAOn) {
        const c = getZoneCodeAtStagePoint(state.chairAX ?? -1.1, state.chairAZ ?? 0.22, state);
        if (c) used.add(c);
      }
      if (state.chairBOn) {
        const c = getZoneCodeAtStagePoint(state.chairBX ?? 1.8, state.chairBZ ?? 0.22, state);
        if (c) used.add(c);
      }
      if (state.doorOn) {
        const c = getZoneCodeAtStagePoint(state.doorX ?? 0, state.doorZ ?? -0.68, state);
        if (c) used.add(c);
      }
      if (state.wallOn) {
        const c = getZoneCodeAtStagePoint(state.wallX ?? 0, state.wallZ ?? 0.25, state);
        if (c) used.add(c);
      }
      return used;
    }

    function toggleAreaPickMode() {
      playTriggerSound('click');
      isAreaPickMode = !isAreaPickMode;
      if (isAreaPickMode && pickedAreaZones.size === 0) {
        (stageState.lights || []).forEach(f => {
          if (f.areaCode) pickedAreaZones.add(f.areaCode);
        });
      }
      syncUIFromState();
    }

    function clearPickedAreaZones() {
      playTriggerSound('click');
      pickedAreaZones.clear();
      syncUIFromState();
    }

    function applySelectiveAreaCodes(targetCodesSet, toastPrefix = '🎭 쓰는 구역') {
      ensureLightsArray(stageState);
      ensureConsoleGroups(stageState);
      const rig = ensureRigging(stageState);
      const zones = getAreaZoneDefs(stageState);
      const orderedZones = zones.filter(z => targetCodesSet.has(z.code));

      // Keep any custom non-area fixtures (specials, moving lights, follow spots) intact
      const nonAreaFixtures = (stageState.lights || []).filter(f => !f.areaCode);
      soloAreaCode = null;
      soloLightId = null;
      selectedFixtureIds.clear();

      const newAreaFixtures = [];
      let ch = nonAreaFixtures.length + 1;
      orderedZones.forEach(zone => {
        const three = buildThreePointAreaFixtures(zone, ch, rig, stageState, true);
        newAreaFixtures.push(...three);
        ch += 3;
      });

      stageState.lights = [...nonAreaFixtures, ...newAreaFixtures];
      ensureAtLeastOneFixture();
      selectedLightIdx = Math.max(0, nonAreaFixtures.length);
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();

      const codeList = orderedZones.map(z => z.code).join(', ');
      showToast(`${toastPrefix}(${codeList} · ${newAreaFixtures.length}ch)만 패치했습니다! (빈 무대 제외)`);
    }

    function patchUsedAreasOnly() {
      playTriggerSound('click');
      const usedCodes = getUsedStageAreaCodes(stageState);
      if (usedCodes.size === 0) {
        usedCodes.add(getActiveAreaGridMode(stageState) === '4x3' ? 'CL1' : 'CC');
      }
      isAreaPickMode = false;
      applySelectiveAreaCodes(usedCodes, '🎭 쓰는 구역');
    }

    function patchPickedAreasOnly() {
      if (pickedAreaZones.size === 0) {
        showToast('먼저 아래 구역 버튼 또는 무대 바닥 구역을 클릭해 선택하세요.');
        return;
      }
      playTriggerSound('click');
      isAreaPickMode = false;
      applySelectiveAreaCodes(pickedAreaZones, '☑️ 선택한 구역');
    }

    function lightActorAreasOnly() {
      playTriggerSound('click');
      ensureLightsArray(stageState);
      const occupied = getActorOccupiedAreaCodes(stageState);
      const areaLights = stageState.lights.filter(f => !!f.areaCode);
      if (areaLights.length === 0) {
        applySelectiveAreaCodes(occupied, '👤 배우 구역');
        return;
      }
      soloAreaCode = null;
      soloLightId = null;
      stageState.lights.forEach(f => {
        if (f.areaCode) {
          f.on = occupied.has(f.areaCode);
          f.muted = false;
        }
      });
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`👤 배우가 위치한 구역(${[...occupied].join(', ')})만 점등했습니다.`);
    }

    function setAllAreaFixturesPower(turnOn) {
      playTriggerSound('click');
      ensureLightsArray(stageState);
      const areaLights = stageState.lights.filter(f => !!f.areaCode);
      if (areaLights.length === 0) {
        showToast('먼저 구역 버튼이나 [✨ 전구역 패치]로 에어리어를 생성하세요.');
        return;
      }
      soloAreaCode = null;
      soloLightId = null;
      areaLights.forEach(f => {
        f.on = turnOn;
        f.muted = false;
      });
      if (turnOn && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(turnOn ? `💡 패치된 모든 에어리어(${areaLights.length}ch)를 점등했습니다.` : '🌑 모든 에어리어 조명을 소등했습니다.');
    }

    function buildThreePointAreaFixtures(zone, startChNum, rig, state = stageState, startOn = true) {
      const { fx, fz, numCols } = getAreaZoneWorldCenter(zone, state);
      const coords = findOptimalAreaCoords(fx, fz, rig, state);
      const propSpread = computeAreaProportionalSpread(state, numCols);
      const backSpread = Number(Math.max(1.1, propSpread * 0.88).toFixed(2));
      const baseProps = {
        on: startOn,
        muted: false,
        target: 'free',
        focusX: fx,
        focusZ: fz,
        areaCode: zone.code,
        color2: '#38bdf8',
        colorPumpMode: 'bump',
        gobo: 'none',
        focus: 85,
        prism: 1,
        iris: 65,
        frost: false,
        ledCellMode: 'all',
        parRot: 0,
        shutterRot: 0,
        fxType: 'none',
        fxSpeed: 1.0,
        fxAmp: 70,
        fxPhase: 0,
        shutter: { top: 0, bottom: 0, left: 0, right: 0 }
      };

      return [
        {
          ...baseProps,
          id: `area-${zone.code}-W-${Date.now()}`,
          name: `Ch.${startChNum} ${zone.code} 웜키`,
          groupId: 'G1',
          areaRole: 'warm',
          coord: coords.warmCoord,
          type: 'fresnel',
          spread: propSpread,
          color: '#fde68a',
          gelLabel: 'R02 앰버 (3200K)',
          intensity: 88
        },
        {
          ...baseProps,
          id: `area-${zone.code}-C-${Date.now() + 1}`,
          name: `Ch.${startChNum + 1} ${zone.code} 쿨필`,
          groupId: 'G2',
          areaRole: 'cool',
          coord: coords.coolCoord,
          type: 'fresnel',
          spread: propSpread,
          color: '#bae6fd',
          gelLabel: 'L201 풀CTB (7500K)',
          intensity: 66
        },
        {
          ...baseProps,
          id: `area-${zone.code}-B-${Date.now() + 2}`,
          name: `Ch.${startChNum + 2} ${zone.code} 백`,
          groupId: 'G3',
          areaRole: 'back',
          coord: coords.backCoord,
          type: 'par',
          spread: backSpread,
          color: '#ffffff',
          gelLabel: 'O/W 순백 (5600K)',
          intensity: 75
        }
      ];
    }

    function generateSingleAreaPlot(code) {
      playTriggerSound('click');
      ensureLightsArray(stageState);
      ensureConsoleGroups(stageState);
      const rig = ensureRigging(stageState);
      const zone = findAreaZoneByCode(code);
      if (!zone) return;

      if (isAreaPickMode) {
        if (pickedAreaZones.has(code)) pickedAreaZones.delete(code);
        else pickedAreaZones.add(code);
        syncUIFromState();
        return;
      }

      const existing = stageState.lights.filter(f => f.areaCode === code);
      if (existing.length > 0) {
        const anyOn = existing.some(f => f.on && !f.muted);
        const nextState = !anyOn;
        soloAreaCode = null;
        soloLightId = null;
        existing.forEach(f => {
          f.on = nextState;
          f.muted = false;
        });
        if (nextState && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
        commitStageChanges();
        showToast(nextState ? `💡 [${zone.label} · ${zone.code}] 구역 점등 (ON)` : `🌑 [${zone.label} · ${zone.code}] 구역 소등 (OFF)`);
        return;
      }

      const startCh = stageState.lights.length + 1;
      const newThree = buildThreePointAreaFixtures(zone, startCh, rig, stageState, true);
      stageState.lights.push(...newThree);
      selectedLightIdx = stageState.lights.length - 3;
      soloAreaCode = null;
      soloLightId = null;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`📐 [${zone.label} · ${zone.code}] 구역만 추가 패치 및 점등 완료.`);
    }

    function generateAllAreasPlot() {
      playTriggerSound('blackout');
      ensureConsoleGroups(stageState);
      const rig = ensureRigging(stageState);
      const zones = getAreaZoneDefs(stageState);
      const occupied = getActorOccupiedAreaCodes(stageState);
      soloAreaCode = null;
      soloLightId = null;
      selectedFixtureIds.clear();
      stageState.lights = [];

      let ch = 1;
      zones.forEach(zone => {
        const isActorHere = occupied.has(zone.code);
        const three = buildThreePointAreaFixtures(zone, ch, rig, stageState, isActorHere);
        stageState.lights.push(...three);
        ch += 3;
      });
      selectedLightIdx = 0;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      const dims = getStageHalfDims(stageState);
      const modeLabel = getActiveAreaGridMode(stageState).toUpperCase();
      showToast(`✨ ${dims.width}×${dims.depth}m ${modeLabel}(${zones.length * 3}ch) 패치 완료 · 배우 구역(${[...occupied].join(', ')}) 자동 점등.`);
    }

    function recalculateExistingAreasToCurrentRigging(silent = false) {
      ensureLightsArray(stageState);
      const rig = ensureRigging(stageState);
      let updatedCount = 0;

      stageState.lights.forEach(fix => {
        if (!fix.areaCode) return;
        const zone = findAreaZoneByCode(fix.areaCode);
        if (!zone) return;
        const { fx, fz, numCols } = getAreaZoneWorldCenter(zone, stageState);
        const propSpread = computeAreaProportionalSpread(stageState, numCols);
        const backSpread = Number(Math.max(1.1, propSpread * 0.88).toFixed(2));
        const coords = findOptimalAreaCoords(fx, fz, rig, stageState);
        fix.focusX = fx;
        fix.focusZ = fz;
        if (fix.areaRole === 'warm') { fix.coord = coords.warmCoord; fix.spread = propSpread; }
        else if (fix.areaRole === 'cool') { fix.coord = coords.coolCoord; fix.spread = propSpread; }
        else if (fix.areaRole === 'back') { fix.coord = coords.backCoord; fix.spread = backSpread; }
        updatedCount++;
      });

      if (updatedCount > 0 && !silent) {
        commitStageChanges();
        showToast(`📐 무대·배관 비율에 맞춰 에어리어 ${updatedCount}채널이 자동 연동되었습니다.`);
      }
      return updatedCount;
    }

    function toggleRiggingBuilder() {
      const panel = document.getElementById('rigging-builder-panel');
      if (!panel) return;
      panel.classList.toggle('hidden');
      renderRiggingBuilderUI();
    }

    function onNewBattenPlacementChange() {
      const val = document.getElementById('new-batten-placement')?.value;
      document.getElementById('new-batten-manual-row')?.classList.toggle('hidden', val !== 'manual');
    }

    function onNewColPlacementChange() {
      const val = document.getElementById('new-col-placement')?.value;
      document.getElementById('new-col-manual-row')?.classList.toggle('hidden', val !== 'manual');
    }

    function onNewWingPlacementChange() {
      const val = document.getElementById('new-wing-placement')?.value;
      document.getElementById('new-wing-manual-row')?.classList.toggle('hidden', val !== 'manual');
    }

    function maybeAutoRecalcAreasAfterRigChange() {
      if (document.getElementById('chk-auto-recalc-areas')?.checked) {
        const count = recalculateExistingAreasToCurrentRigging(true);
        if (count > 0) return ` (+ 에어리어 ${count}ch 자동 재배치)`;
      }
      return '';
    }

    function equalizeOverheadBattens() {
      playTriggerSound('click');
      const rig = ensureRigging(stageState);
      const overhead = rig.battenRows.filter(r => r.key !== 'FL');
      const floorRow = rig.battenRows.find(r => r.key === 'FL');
      const n = overhead.length;
      if (n > 1) {
        const minZ = -0.86;
        const maxZ = 1.05;
        overhead.forEach((r, idx) => {
          r.z = Number((minZ + (idx / (n - 1)) * (maxZ - minZ)).toFixed(2));
        });
      }
      rig.battenRows = floorRow ? [...overhead, floorRow] : overhead;
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`⚖️ 상부 바텐 ${n}줄이 등간격으로 정렬되었습니다.${extraMsg}`);
    }

    function equalizeBattenColumns() {
      playTriggerSound('click');
      const rig = ensureRigging(stageState);
      const { halfW } = getStageHalfDims(stageState);
      const cols = rig.battenCols;
      const n = cols.length;
      if (n > 1) {
        const span = halfW * 0.87;
        cols.forEach((c, idx) => {
          c.x = Number((((idx / (n - 1)) * 2 - 1) * span).toFixed(2));
        });
      }
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`⚖️ 바텐 가로 좌표 ${n}개가 좌우 등간격으로 정렬되었습니다.${extraMsg}`);
    }

    function equalizeSideWings() {
      playTriggerSound('click');
      const rig = ensureRigging(stageState);
      const wings = rig.sideWings;
      const n = wings.length;
      if (n > 1) {
        const frontZ = 0.74;
        const backZ = -0.74;
        wings.forEach((w, idx) => {
          w.z = Number((frontZ + (idx / (n - 1)) * (backZ - frontZ)).toFixed(2));
        });
      }
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`⚖️ 좌·우 사이드 붐대 ${n}개 날개가 등간격으로 정렬되었습니다.`);
    }

    function addCustomOverheadBatten() {
      const rig = ensureRigging(stageState);
      const rawKey = (document.getElementById('new-batten-name')?.value || '').trim().toUpperCase();
      const mode = document.getElementById('new-batten-placement')?.value || 'equal';
      const y = parseFloat(document.getElementById('new-batten-y')?.value) || 3.55;
      const key = rawKey || `B${rig.battenRows.filter(r => r.key !== 'FL').length + 1}`;
      if (rig.battenRows.some(r => r.key === key)) {
        showToast(`이미 [${key}] 바텐 이름이 존재합니다.`);
        return;
      }

      const floorRow = rig.battenRows.find(r => r.key === 'FL');
      let overhead = rig.battenRows.filter(r => r.key !== 'FL');

      if (mode === 'equal') {
        const insertIdx = Math.max(0, overhead.length - 2);
        overhead.splice(insertIdx, 0, { key, label: `${key} 추가`, z: 0, y });
        const n = overhead.length;
        overhead.forEach((r, idx) => {
          r.z = Number((-0.86 + (idx / Math.max(1, n - 1)) * 1.91).toFixed(2));
        });
      } else if (mode.startsWith('between:')) {
        const idxA = parseInt(mode.split(':')[1], 10);
        const rA = overhead[idxA];
        const rB = overhead[idxA + 1];
        const midZ = rA && rB ? Number(((rA.z + rB.z) / 2).toFixed(2)) : 0;
        overhead.splice(idxA + 1, 0, { key, label: `${key} 사이`, z: midZ, y });
      } else {
        const manualZ = Math.max(-0.92, Math.min(1.08, parseFloat(document.getElementById('new-batten-z')?.value) || 0));
        overhead.push({ key, label: `${key} 지정`, z: manualZ, y });
        overhead.sort((a, b) => a.z - b.z);
      }

      rig.battenRows = floorRow ? [...overhead, floorRow] : overhead;
      document.getElementById('new-batten-name').value = '';
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      playTriggerSound('click');
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`➕ 상부 바텐 [${key}] 추가 완료!${extraMsg}`);
    }

    function removeCustomOverheadBatten(key) {
      const rig = ensureRigging(stageState);
      if (key === 'FL' || rig.battenRows.filter(r => r.key !== 'FL').length <= 2) return;
      rig.battenRows = rig.battenRows.filter(r => r.key !== key);
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`🗑️ 상부 바텐 [${key}] 삭제 완료.${extraMsg}`);
    }

    function addCustomBattenCol() {
      const rig = ensureRigging(stageState);
      const { halfW } = getStageHalfDims(stageState);
      const rawKey = (document.getElementById('new-col-name')?.value || '').trim().toUpperCase();
      const mode = document.getElementById('new-col-placement')?.value || 'equal';
      const key = rawKey || `P${rig.battenCols.length + 1}`;
      if (rig.battenCols.some(c => c.key === key)) {
        showToast(`이미 [${key}] 가로 좌표가 존재합니다.`);
        return;
      }

      if (mode === 'equal') {
        rig.battenCols.push({ key, x: 0 });
        const n = rig.battenCols.length;
        const span = halfW * 0.87;
        rig.battenCols.forEach((c, idx) => {
          c.x = Number((((idx / Math.max(1, n - 1)) * 2 - 1) * span).toFixed(2));
        });
      } else if (mode.startsWith('between:')) {
        const idxA = parseInt(mode.split(':')[1], 10);
        const cA = rig.battenCols[idxA];
        const cB = rig.battenCols[idxA + 1];
        const midX = cA && cB ? Number(((cA.x + cB.x) / 2).toFixed(2)) : 0;
        rig.battenCols.splice(idxA + 1, 0, { key, x: midX });
      } else {
        const manualX = Math.max(-(halfW - 0.3), Math.min(halfW - 0.3, parseFloat(document.getElementById('new-col-x')?.value) || 0));
        rig.battenCols.push({ key, x: manualX });
        rig.battenCols.sort((a, b) => a.x - b.x);
      }

      document.getElementById('new-col-name').value = '';
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      playTriggerSound('click');
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`➕ 가로 좌표 [${key}] 추가 완료!${extraMsg}`);
    }

    function removeCustomBattenCol(key) {
      const rig = ensureRigging(stageState);
      if (rig.battenCols.length <= 3) return;
      rig.battenCols = rig.battenCols.filter(c => c.key !== key);
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`🗑️ 가로 좌표 [${key}] 삭제 완료.${extraMsg}`);
    }

    function addCustomSideWing() {
      const rig = ensureRigging(stageState);
      const rawKey = (document.getElementById('new-wing-name')?.value || '').trim();
      const mode = document.getElementById('new-wing-placement')?.value || 'equal';
      const key = rawKey || `${rig.sideWings.length + 1}`;
      if (rig.sideWings.some(w => w.key === key)) {
        showToast(`이미 [${key}]번 사이드 날개가 존재합니다.`);
        return;
      }

      if (mode === 'equal') {
        rig.sideWings.push({ key, label: `날개(${key})`, z: 0 });
        const n = rig.sideWings.length;
        rig.sideWings.forEach((w, idx) => {
          w.z = Number((0.74 + (idx / Math.max(1, n - 1)) * -1.48).toFixed(2));
        });
      } else if (mode.startsWith('between:')) {
        const idxA = parseInt(mode.split(':')[1], 10);
        const wA = rig.sideWings[idxA];
        const wB = rig.sideWings[idxA + 1];
        const midZ = wA && wB ? Number(((wA.z + wB.z) / 2).toFixed(2)) : 0;
        rig.sideWings.splice(idxA + 1, 0, { key, label: `날개(${key})`, z: midZ });
      } else {
        const manualZ = Math.max(-0.92, Math.min(0.92, parseFloat(document.getElementById('new-wing-z')?.value) || 0));
        rig.sideWings.push({ key, label: `날개(${key})`, z: manualZ });
        rig.sideWings.sort((a, b) => b.z - a.z);
      }

      document.getElementById('new-wing-name').value = '';
      playTriggerSound('click');
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`➕ 좌·우 사이드 날개 [SL${key}/SR${key}] 추가 완료.`);
    }

    function removeCustomSideWing(key) {
      const rig = ensureRigging(stageState);
      if (rig.sideWings.length <= 2) return;
      rig.sideWings = rig.sideWings.filter(w => w.key !== key);
      commitStageChanges();
      renderRiggingBuilderUI();
    }

    function resetCustomRigging() {
      playTriggerSound('click');
      stageState.rigging = getDefaultRigging(stageState.stageWidth || DEFAULT_STAGE_W);
      const extraMsg = maybeAutoRecalcAreasAfterRigChange();
      commitStageChanges();
      renderRiggingBuilderUI();
      showToast(`기본 배관(상부 8바텐 · 9좌표 · 4날개)으로 초기화되었습니다.${extraMsg}`);
    }

    function renderRiggingBuilderUI() {
      const rig = ensureRigging(stageState);
      const battenSel = document.getElementById('new-batten-placement');
      const colSel = document.getElementById('new-col-placement');
      const wingSel = document.getElementById('new-wing-placement');
      const battenTags = document.getElementById('custom-batten-tags');
      const colTags = document.getElementById('custom-col-tags');
      const wingTags = document.getElementById('custom-wing-tags');
      if (!battenSel || !battenTags) return;

      const overhead = rig.battenRows.filter(r => r.key !== 'FL');
      let bOpts = `<option value="equal">✨ 전체 등간격 자동 재배치(추천)</option>`;
      for (let i = 0; i < overhead.length - 1; i++) {
        bOpts += `<option value="between:${i}">[${overhead[i].key}] ↔ [${overhead[i + 1].key}] 사이 정중앙</option>`;
      }
      bOpts += `<option value="manual">직접 깊이·높이 입력</option>`;
      battenSel.innerHTML = bOpts;
      onNewBattenPlacementChange();

      let cOpts = `<option value="equal">✨ 좌우 등간격 자동 재배치(추천)</option>`;
      for (let i = 0; i < rig.battenCols.length - 1; i++) {
        cOpts += `<option value="between:${i}">[${rig.battenCols[i].key}] ↔ [${rig.battenCols[i + 1].key}] 사이 정중앙</option>`;
      }
      cOpts += `<option value="manual">직접 가로 X(m) 입력</option>`;
      colSel.innerHTML = cOpts;
      onNewColPlacementChange();

      let wOpts = `<option value="equal">✨ 앞뒤 등간격 자동 재배치(추천)</option>`;
      for (let i = 0; i < rig.sideWings.length - 1; i++) {
        wOpts += `<option value="between:${i}">[${rig.sideWings[i].key}번] ↔ [${rig.sideWings[i + 1].key}번] 사이 정중앙</option>`;
      }
      wOpts += `<option value="manual">직접 날개 깊이 입력</option>`;
      wingSel.innerHTML = wOpts;
      onNewWingPlacementChange();

      battenTags.innerHTML = overhead.map(r => `
        <span class="px-1.5 py-0.5 rounded bg-emerald-100 border border-stone-700 font-mono-tech font-bold inline-flex items-center gap-1">
          ${r.key}(${r.z > 0 ? '+' : ''}${r.z})
          ${overhead.length > 2 ? `<button onclick="removeCustomOverheadBatten('${r.key}')" class="text-rose-700 font-black">✕</button>` : ''}
        </span>
      `).join('');

      colTags.innerHTML = rig.battenCols.map(c => `
        <span class="px-1.5 py-0.5 rounded bg-amber-100 border border-stone-700 font-mono-tech font-bold inline-flex items-center gap-1">
          ${c.key}(${c.x}m)
          ${rig.battenCols.length > 3 ? `<button onclick="removeCustomBattenCol('${c.key}')" class="text-rose-700 font-black">✕</button>` : ''}
        </span>
      `).join('');

      wingTags.innerHTML = rig.sideWings.map(w => `
        <span class="px-1.5 py-0.5 rounded bg-sky-100 border border-stone-700 font-mono-tech font-bold inline-flex items-center gap-1">
          SL/SR${w.key}(${w.z})
          ${rig.sideWings.length > 2 ? `<button onclick="removeCustomSideWing('${w.key}')" class="text-rose-700 font-black">✕</button>` : ''}
        </span>
      `).join('');
    }

    function toggleSideBoomWidth() {
      playTriggerSound('click');
      stageState.sideBoomInner = !stageState.sideBoomInner;
      commitStageChanges();
    }

    function snapFixtureToPureEyeLevelSide() {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      const rig = ensureRigging(stageState);
      const targ = getFixtureTargetPos(fix, stageState);

      let bestW = rig.sideWings[1] || rig.sideWings[0];
      let minDz = Infinity;
      rig.sideWings.forEach(w => {
        const d = Math.abs(w.z - targ.z);
        if (d < minDz) { minDz = d; bestW = w; }
      });

      const sideKey = targ.x >= 0 ? 'SL' : 'SR';
      const code = `${sideKey}${bestW.key}-중`;
      fix.coord = code;
      fix.on = true;
      fix.muted = false;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`🎯 [${targ.label}] 동일선 정측면 아이레벨 [${code}] 설치 완료.`);
    }

    function renderBattenCoordinateGrid(fix) {
      const battenGrid = document.getElementById('batten-coord-grid');
      const sideGrid = document.getElementById('side-boom-coord-grid');
      const coordBadge = document.getElementById('val-fix-coord');
      const widthBtn = document.getElementById('btn-side-width');
      if (!battenGrid) return;

      const rig = ensureRigging(stageState);
      if (widthBtn) widthBtn.textContent = stageState.sideBoomInner ? '↔ 날개폭: 내측' : '↔ 날개폭: 외측';

      const activeCoord = fix ? (fix.coord || computeFixture3DStageSource(fix, stageState).coordCode) : '';
      if (coordBadge) coordBadge.textContent = activeCoord ? `📍 ${activeCoord}` : '📍 미지정';

      const colCount = rig.battenCols.length;
      battenGrid.innerHTML = rig.battenRows.map(row => {
        const colsHTML = rig.battenCols.map(col => {
          const code = `${row.key}-${col.key}`;
          const isAct = activeCoord === code;
          return `
            <button onclick="setFixtureBattenCoord('${code}')"
              class="coord-cell paper-btn py-0.5 px-0.5 rounded text-[9px] font-mono-tech font-bold ${isAct ? 'active' : 'bg-white'}">
              ${col.key}
            </button>
          `;
        }).join('');
        return `
          <div class="grid gap-0.5 items-center" style="grid-template-columns: 3.6rem repeat(${colCount}, minmax(0, 1fr));">
            <span class="text-[9px] font-black text-stone-700 truncate">${escHtml(row.label)}</span>
            ${colsHTML}
          </div>
        `;
      }).join('');

      if (sideGrid) {
        sideGrid.innerHTML = ['SL', 'SR'].map(sideKey => {
          const rowsHTML = rig.sideWings.map(w => {
            const btns = rig.sideHeights.map(h => {
              const code = `${sideKey}${w.key}-${h.key}`;
              const isAct = activeCoord === code;
              return `
                <button onclick="setFixtureBattenCoord('${code}')"
                  class="coord-cell paper-btn py-0.5 px-0.5 rounded text-[8.5px] font-mono-tech font-bold ${isAct ? 'active' : 'bg-white'}">
                  ${h.key}
                </button>
              `;
            }).join('');
            return `
              <div class="flex items-center justify-between gap-1">
                <span class="text-[9px] font-black text-stone-700 shrink-0">${sideKey}${w.key}</span>
                <div class="grid grid-cols-4 gap-0.5 flex-1">${btns}</div>
              </div>
            `;
          }).join('');
          return `<div class="p-1.5 rounded-lg bg-white/80 border border-stone-400 space-y-1">${rowsHTML}</div>`;
        }).join('');
      }
    }

    function renderFixtureInventoryChips() {
      const list = document.getElementById('fixture-chips-list');
      if (!list) return;
      ensureLightsArray(stageState);
      const groups = ensureConsoleGroups(stageState);
      renderSubmastersGrid();
      renderQuickLooksStrip();

      const validIds = new Set(stageState.lights.map(f => f.id));
      for (const id of [...selectedFixtureIds]) {
        if (!validIds.has(id)) selectedFixtureIds.delete(id);
      }

      const totalBadge = document.getElementById('badge-total-channels');
      if (totalBadge) totalBadge.textContent = `${stageState.lights.length}ch`;
      updateSmartCleanupCounts();

      const grpSelect = document.getElementById('select-fix-group');
      const curFix = stageState.lights[selectedLightIdx];
      if (grpSelect && curFix) {
        grpSelect.innerHTML = `<option value="">미분류</option>` + groups.map(g =>
          `<option value="${g.id}" ${curFix.groupId === g.id ? 'selected' : ''}>${escHtml(g.name)}</option>`
        ).join('');
      }

      const jumpSel = document.getElementById('select-inspector-channel-jump');
      if (jumpSel) {
        jumpSel.innerHTML = stageState.lights.map((f, idx) => {
          const coord = f.coord || computeFixture3DStageSource(f, stageState).coordCode;
          return `<option value="${idx}" ${idx === selectedLightIdx ? 'selected' : ''}>${escHtml(f.name || `Ch.${idx + 1}`)} [${coord}] · ${f.on ? `${f.intensity ?? 90}%` : 'OFF'}</option>`;
        }).join('');
      }

      const batchMoveSel = document.getElementById('select-batch-move-group');
      if (batchMoveSel) {
        batchMoveSel.innerHTML = `<option value="">📁 그룹이동...</option><option value="__UNGROUPED__">📂 미분류로</option>` +
          groups.map(g => `<option value="${g.id}">${escHtml(g.name)}</option>`).join('');
      }

      const filteredItems = getFilteredFixturesList();
      const filteredIdxSet = new Set(filteredItems.map(item => item.idx));

      const allFilteredChecked = filteredItems.length > 0 && filteredItems.every(({ fix }) => selectedFixtureIds.has(fix.id));
      const selAllChk = document.getElementById('chk-select-all-filtered');
      const selAllLbl = document.getElementById('lbl-select-all-filtered');
      if (selAllChk) selAllChk.checked = allFilteredChecked;
      if (selAllLbl) selAllLbl.textContent = `현재 목록 전체선택 (${filteredItems.length}개)`;

      const batchBar = document.getElementById('batch-action-bar');
      const batchCountLbl = document.getElementById('lbl-batch-selected-count');
      if (batchBar) batchBar.classList.toggle('hidden', selectedFixtureIds.size === 0);
      if (batchCountLbl) batchCountLbl.textContent = `✅ ${selectedFixtureIds.size}개 채널 선택됨`;
      document.getElementById('btn-batch-paste-look')?.classList.toggle('hidden', !copiedLookProps);

      const renderChannelListRow = (fix, idx) => {
        const isSel = idx === selectedLightIdx;
        const isChecked = selectedFixtureIds.has(fix.id);
        const isSolo = soloLightId === fix.id;
        const isMuted = !!fix.muted;
        const isOff = !fix.on || isMuted;
        const coordLabel = fix.coord || computeFixture3DStageSource(fix, stageState).coordCode;
        const isColorPump = fix.fxType === 'color_pump';
        const swatchBg = isColorPump
          ? `linear-gradient(135deg, ${fix.color || '#fde68a'} 50%, ${fix.color2 || '#7dd3fc'} 50%)`
          : (fix.color || '#fde68a');

        return `
          <div onclick="selectFixture(${idx})" ondblclick="openFixtureInspector(${idx})"
            class="fix-chip paper-btn px-2 py-1 rounded-xl flex items-center justify-between gap-1 cursor-pointer ${isSel ? 'active' : isChecked ? 'bg-amber-100' : 'bg-white'} ${isOff ? 'opacity-65' : ''}">
            <div class="flex items-center gap-1.5 min-w-0 flex-1">
              <input type="checkbox" ${isChecked ? 'checked' : ''} onclick="toggleFixtureSelection('${fix.id}', ${idx}, event)"
                class="w-3.5 h-3.5 accent-amber-600 rounded shrink-0 cursor-pointer" title="체크하여 일괄 삭제·편집 (Shift+클릭 범위선택)" />
              <span class="w-3 h-3 rounded-full border border-stone-900 shrink-0" style="background:${swatchBg}"></span>
              <span class="font-black text-[10.5px] truncate">${escHtml(fix.name || `Ch.${idx + 1}`)}</span>
              <span class="px-1 py-0.2 rounded bg-emerald-100 border border-stone-700 text-[9px] font-mono-tech font-bold text-stone-800 shrink-0">${coordLabel}</span>
              <span class="font-mono-tech text-[9px] font-bold text-stone-600 shrink-0">${fix.on ? `${fix.intensity ?? 90}%` : 'OFF'}</span>
            </div>
            <div class="flex items-center gap-0.5 shrink-0" onclick="event.stopPropagation()">
              <button onclick="openFixtureInspector(${idx})" title="조명기 상세 설정 열기"
                class="px-1.5 py-0.5 rounded border border-stone-800 text-[9px] font-black bg-sky-100 text-sky-950 hover:bg-sky-200">🔧</button>
              <button onclick="toggleFixtureSolo('${fix.id}')" title="단독 점등 (Solo)"
                class="px-1.5 py-0.5 rounded border border-stone-900 text-[9px] font-black ${isSolo ? 'bg-amber-400 text-stone-900' : 'bg-stone-100 text-stone-600'}">S</button>
              <button onclick="toggleFixtureMute(${idx})" title="임시 소등 (Mute)"
                class="px-1.5 py-0.5 rounded border border-stone-900 text-[9px] font-black ${isMuted ? 'bg-rose-500 text-white' : 'bg-stone-100 text-stone-600'}">M</button>
              ${stageState.lights.length > 1 ? `
                <button onclick="removeFixture(${idx})" title="조명기 삭제"
                  class="px-1.5 py-0.5 rounded border border-stone-900 text-[9px] font-black bg-rose-100 text-rose-800 hover:bg-rose-200">✕</button>
              ` : ''}
            </div>
          </div>
        `;
      };

      const renderChannelTile = (fix, idx) => {
        const isSel = idx === selectedLightIdx;
        const isChecked = selectedFixtureIds.has(fix.id);
        const isOff = !fix.on || !!fix.muted;
        const coordLabel = fix.coord || computeFixture3DStageSource(fix, stageState).coordCode;
        const shortName = (fix.name || `Ch.${idx + 1}`).replace(/^Ch\.(\d+).*/, 'Ch.$1');
        const subTag = (fix.name || '').replace(/^Ch\.\d+\s*/, '').slice(0, 5) || coordLabel;

        return `
          <div onclick="selectFixture(${idx})" ondblclick="openFixtureInspector(${idx})"
            title="${escHtml(fix.name || `Ch.${idx + 1}`)} [${coordLabel}] · 더블클릭 상세설정"
            class="rounded-lg border-2 ${isSel ? 'border-amber-500 ring-2 ring-amber-400' : isChecked ? 'border-rose-600 bg-amber-100' : 'border-stone-800 bg-white'} overflow-hidden cursor-pointer flex flex-col justify-between p-1 text-center transition ${isOff ? 'opacity-50' : ''}">
            <div class="flex items-center justify-between gap-0.5">
              <input type="checkbox" ${isChecked ? 'checked' : ''} onclick="toggleFixtureSelection('${fix.id}', ${idx}, event)"
                class="w-3 h-3 accent-amber-600 cursor-pointer" />
              <span class="w-2.5 h-2.5 rounded-full border border-stone-900" style="background:${fix.color || '#fde68a'}"></span>
            </div>
            <div class="font-mono-tech font-black text-[9.5px] text-stone-950 leading-tight mt-0.5 truncate">${escHtml(shortName)}</div>
            <div class="text-[8px] font-bold text-stone-600 truncate leading-tight">${subTag}</div>
            <div class="mt-0.5 px-0.5 rounded bg-stone-900 text-white font-mono-tech font-bold text-[8.5px]">${fix.on ? `${fix.intensity ?? 90}%` : 'OFF'}</div>
          </div>
        `;
      };

      const renderMemberContainer = (members) => {
        if (members.length === 0) {
          return `<div class="text-[10px] text-stone-500 font-bold text-center py-1.5">표시할 채널 없음</div>`;
        }
        if (channelViewMode === 'grid') {
          return `<div class="grid grid-cols-6 gap-1">${members.map(m => renderChannelTile(m.fix, m.idx)).join('')}</div>`;
        }
        return `<div class="space-y-1">${members.map(m => renderChannelListRow(m.fix, m.idx)).join('')}</div>`;
      };

      let html = groups.map(grp => {
        const members = [];
        stageState.lights.forEach((f, idx) => {
          if (f.groupId === grp.id && filteredIdxSet.has(idx)) members.push({ fix: f, idx });
        });
        if ((channelSearchQuery || channelFilterType !== 'all') && members.length === 0) return '';

        const isCollapsed = !!collapsedGroupIds[grp.id];
        const anyOn = members.some(m => m.fix.on && !m.fix.muted);
        const allGroupChecked = members.length > 0 && members.every(m => selectedFixtureIds.has(m.fix.id));
        const masterVal = grp.master ?? 100;

        return `
          <div class="rounded-2xl border-2 border-stone-800 bg-amber-50/60 overflow-hidden shadow-[1.5px_1.5px_0px_#231f20]">
            <div class="px-2 py-1.5 bg-amber-200/80 border-b border-stone-800 space-y-1">
              <div class="flex items-center justify-between gap-1">
                <div class="flex items-center gap-1 flex-1 min-w-0">
                  <input type="checkbox" ${allGroupChecked ? 'checked' : ''} onchange="toggleGroupSelectionById('${grp.id}', this.checked)"
                    title="이 그룹 소속 조명 전체 선택/해제"
                    class="w-3.5 h-3.5 accent-amber-600 rounded shrink-0 cursor-pointer" />
                  <button onclick="toggleGroupCollapse('${grp.id}')" class="px-1 py-0.5 rounded bg-white/80 border border-stone-700 text-[9px] font-black shrink-0" title="그룹 접기/펼치기">
                    ${isCollapsed ? '▶' : '▼'}
                  </button>
                  <input type="text" value="${escHtml(grp.name)}" onchange="renameConsoleGroupById('${grp.id}', this.value)"
                    title="그룹 이름 클릭해서 수정"
                    class="w-full px-1.5 py-0.5 rounded bg-white/90 hover:bg-white border border-stone-700 font-black text-[10px] text-stone-900 truncate" />
                  <span class="px-1.5 py-0.5 rounded bg-stone-900 text-white font-mono-tech text-[9px] font-bold shrink-0">${members.length}ch</span>
                </div>
                <div class="flex items-center gap-0.5 shrink-0">
                  <button onclick="setGroupPowerById('${grp.id}', true)" class="px-1.5 py-0.5 rounded border border-stone-900 text-[8.5px] font-black ${anyOn ? 'bg-emerald-300 text-stone-950' : 'bg-white text-stone-700'}">ON</button>
                  <button onclick="setGroupPowerById('${grp.id}', false)" class="px-1.5 py-0.5 rounded border border-stone-900 text-[8.5px] font-black bg-stone-200 text-stone-800">OFF</button>
                  <input type="color" value="#fde68a" onchange="applyGroupGelColorById('${grp.id}', this.value)" title="그룹 전체 일괄 색상 변경"
                    class="w-4 h-5 rounded border border-stone-800 cursor-pointer bg-white" />
                  ${groups.length > 1 ? `
                    <button onclick="ungroupOnlyById('${grp.id}')" title="폴더만 해제 (소속 조명은 미분류로 유지)"
                      class="px-1 py-0.5 rounded border border-stone-800 bg-white text-stone-800 text-[8.5px] font-black">📂</button>
                  ` : ''}
                  <button onclick="deleteGroupAndFixturesById('${grp.id}')" title="그룹과 소속 조명 일괄 삭제"
                    class="px-1 py-0.5 rounded border border-stone-800 bg-rose-200 text-rose-950 text-[8.5px] font-black">🗑️</button>
                </div>
              </div>
              <div class="flex items-center gap-1.5 text-[9px] font-bold text-stone-800">
                <span class="shrink-0">그룹 마스터</span>
                <input type="range" min="0" max="100" step="5" value="${masterVal}" oninput="onGroupMasterSliderChangeById('${grp.id}', this.value)" />
                <span class="font-mono-tech font-black w-8 text-right">${masterVal}%</span>
              </div>
            </div>
            <div class="${isCollapsed ? 'hidden' : 'p-1.5'}">
              ${renderMemberContainer(members)}
            </div>
          </div>
        `;
      }).join('');

      const ungrouped = [];
      stageState.lights.forEach((f, idx) => {
        if ((!f.groupId || !groups.some(g => g.id === f.groupId)) && filteredIdxSet.has(idx)) ungrouped.push({ fix: f, idx });
      });

      if (ungrouped.length > 0) {
        html += `
          <div class="rounded-2xl border-2 border-stone-700 bg-white/90 overflow-hidden">
            <div class="px-2.5 py-1 bg-stone-200 border-b border-stone-700 flex items-center justify-between text-[10px] font-black text-stone-800">
              <span>📂 미분류 채널 (${ungrouped.length}ch)</span>
              <span class="text-[9px] font-bold text-stone-600">체크 후 상단에서 그룹이동</span>
            </div>
            <div class="p-1.5">
              ${renderMemberContainer(ungrouped)}
            </div>
          </div>
        `;
      }

      if (!html.trim()) {
        html = `<div class="p-4 rounded-xl bg-white border border-stone-400 text-center text-[11px] font-bold text-stone-600">검색·필터 조건에 일치하는 채널이 없습니다.</div>`;
      }

      list.innerHTML = html;
    }

    function syncUIFromState() {
      const s = stageState;
      const dims = getStageHalfDims(s);
      const isWhiteMode = (s.ambient ?? 100) >= 80;
      document.getElementById('mode-pill-white')?.classList.toggle('active', isWhiteMode);
      document.getElementById('mode-pill-blackout')?.classList.toggle('active', !isWhiteMode);

      const amb = s.ambient ?? 100;
      document.getElementById('slider-ambient').value = amb;
      document.getElementById('val-ambient').textContent = `${amb}%`;
      const hz = s.haze ?? 35;
      if (document.getElementById('slider-haze')) document.getElementById('slider-haze').value = hz;
      if (document.getElementById('val-haze')) document.getElementById('val-haze').textContent = `${hz}%`;
      document.getElementById('chk-show-beam-guide').checked = !!s.showBeamGuide;

      document.getElementById('chk-cyc-on').checked = !!s.cycOn;
      document.getElementById('lbl-cyc-on').textContent = s.cycOn ? 'ON' : '꺼짐';
      document.getElementById('color-cyc-top').value = s.cycTopColor || '#1e1b4b';
      document.getElementById('color-cyc-bot').value = s.cycBotColor || '#f43f5e';
      const cycInt = s.cycIntensity ?? 85;
      document.getElementById('slider-cyc-intensity').value = cycInt;
      document.getElementById('val-cyc-intensity').textContent = `${cycInt}%`;

      const gridMode = getActiveAreaGridMode(s);
      const numCols = gridMode === '4x3' ? 4 : 3;
      const zones = getAreaZoneDefs(s);
      const cellW = (dims.width / numCols).toFixed(1);
      const cellD = (dims.depth / 3).toFixed(1);
      const activeAreaSpread = computeAreaProportionalSpread(s, numCols);

      const dimPill = document.getElementById('lbl-stage-dim-pill');
      if (dimPill) dimPill.textContent = `${dims.width.toFixed(1)}m × ${dims.depth.toFixed(1)}m`;

      document.getElementById('btn-grid-3x3')?.classList.toggle('bg-amber-300', gridMode === '3x3');
      document.getElementById('btn-grid-3x3')?.classList.toggle('bg-white', gridMode !== '3x3');
      document.getElementById('btn-grid-4x3')?.classList.toggle('bg-amber-300', gridMode === '4x3');
      document.getElementById('btn-grid-4x3')?.classList.toggle('bg-white', gridMode !== '4x3');
      const genAllBtn = document.getElementById('btn-gen-all-areas');
      if (genAllBtn) genAllBtn.textContent = `✨ 전구역(${zones.length * 3}ch) 패치`;

      // Sync Area Pool Diameter Slider & Presets
      if (document.getElementById('slider-area-spread')) document.getElementById('slider-area-spread').value = activeAreaSpread;
      if (document.getElementById('val-area-spread')) document.getElementById('val-area-spread').textContent = `${activeAreaSpread.toFixed(1)}m`;
      const curScaleMult = s.areaCustomSpread ? null : (Number(s.areaScaleMult) || 1.0);
      [0.75, 1, 1.25].forEach(m => {
        const pBtn = document.getElementById(`area-preset-${m}`);
        if (pBtn) {
          pBtn.classList.toggle('active', curScaleMult === m);
          pBtn.classList.toggle('bg-white', curScaleMult !== m);
        }
      });

      const autoTrackChk = document.getElementById('chk-auto-track-actors');
      if (autoTrackChk) autoTrackChk.checked = !!s.autoTrackActors;

      const pickBtn = document.getElementById('btn-toggle-area-pick');
      if (pickBtn) {
        pickBtn.classList.toggle('bg-purple-300', isAreaPickMode);
        pickBtn.classList.toggle('bg-white', !isAreaPickMode);
      }
      const pickStrip = document.getElementById('area-pick-action-strip');
      if (pickStrip) pickStrip.classList.toggle('hidden', !isAreaPickMode);
      const pickCountLbl = document.getElementById('lbl-picked-area-count');
      if (pickCountLbl) pickCountLbl.textContent = `☑️ ${pickedAreaZones.size}개 구역 선택됨`;

      const areaCellInfo = document.getElementById('lbl-area-cell-info');
      if (areaCellInfo) {
        areaCellInfo.innerHTML = isAreaPickMode
          ? `☑️ <b>골라담기 모드:</b> 원하는 구역 버튼(또는 바닥 구역)을 여러 개 누른 뒤 <b>[✨ 선택 구역만 패치]</b>를 누르세요.`
          : `※ <b>${gridMode.toUpperCase()}</b> 구역당 <b>${cellW}×${cellD}m</b> · 빔 <b>${activeAreaSpread.toFixed(1)}m</b> · <b>[🎭 쓰는구역만 패치]</b>로 사용 공간만 점등`;
      }
      const areaBadge = document.getElementById('val-stage-area-badge');
      if (areaBadge) areaBadge.textContent = `구역당 ${cellW}×${cellD}m`;
      if (document.getElementById('slider-stage-width')) document.getElementById('slider-stage-width').value = dims.width;
      if (document.getElementById('val-stage-width')) document.getElementById('val-stage-width').textContent = `${dims.width.toFixed(1)}m (구역 ${cellW}m)`;
      if (document.getElementById('slider-stage-depth')) document.getElementById('slider-stage-depth').value = dims.depth;
      if (document.getElementById('val-stage-depth')) document.getElementById('val-stage-depth').textContent = `${dims.depth.toFixed(1)}m (구역 ${cellD}m)`;

      ['7.8x4.8', '10.8x6.6', '14.4x9'].forEach(k => {
        const [pw, pd] = k.split('x').map(Number);
        const isMatch = Math.abs(dims.width - pw) < 0.15 && Math.abs(dims.depth - pd) < 0.15;
        document.getElementById(`sz-tab-${k}`)?.classList.toggle('active', isMatch);
      });

      const usedByScene = getUsedStageAreaCodes(s);
      const areaGridEl = document.getElementById('area-zone-buttons-grid');
      if (areaGridEl) {
        areaGridEl.className = `grid ${gridMode === '4x3' ? 'grid-cols-4' : 'grid-cols-3'} gap-1 text-[9.5px]`;
        areaGridEl.innerHTML = zones.map(z => {
          const zFixtures = (s.lights || []).filter(f => f.areaCode === z.code);
          const hasArea = zFixtures.length > 0;
          const isLit = zFixtures.some(f => isFixtureActive(f));
          const isPicked = isAreaPickMode && pickedAreaZones.has(z.code);
          const isUsed = usedByScene.has(z.code);
          const stateCls = isPicked
            ? 'bg-purple-300 border-purple-900 font-black'
            : isLit
              ? 'active'
              : hasArea
                ? 'bg-sky-100 text-sky-900 font-black'
                : 'bg-white';
          return `
            <button onclick="generateSingleAreaPlot('${z.code}')" id="area-btn-${z.code}"
              title="${z.label} (${z.code})${isUsed ? ' · 현재 배우/소품 사용 구역' : ' · 빈 구역'}"
              class="area-cell-btn paper-btn py-1 px-0.5 rounded font-bold ${stateCls}">
              ${isUsed ? '●' : ''}${z.label}
            </button>
          `;
        }).join('');
      }

      const pasteBtn = document.getElementById('btn-inspector-paste-look');
      if (pasteBtn) pasteBtn.classList.toggle('opacity-50', !copiedLookProps);

      renderFixtureInventoryChips();
      renderAdvancedGroupChaseList();

      const fix = s.lights[selectedLightIdx];
      renderBattenCoordinateGrid(fix);

      const advSelLbl = document.getElementById('lbl-adv-selected-ch');
      if (advSelLbl && fix) advSelLbl.textContent = fix.name || `Ch.${selectedLightIdx + 1}`;
      ['3d', 'plot2d', 'heatmap'].forEach(m => {
        const advVpBtn = document.getElementById(`adv-vp-${m}`);
        if (advVpBtn) {
          advVpBtn.classList.toggle('bg-amber-300', viewportDisplayMode === m);
          advVpBtn.classList.toggle('bg-white', viewportDisplayMode !== m);
        }
      });

      if (fix) {
        const isMov = isMovingFixture(fix);
        const typeIcons = {
          moving_spot: '🎯',
          moving_wash: '🌊',
          moving_beam: '⚡',
          ellipsoidal: '🔦',
          par: '🔆',
          follow_spot: '🌟',
          led_bar: '📏',
          fresnel: '💡'
        };
        document.getElementById('lbl-selected-fix-icon').textContent = typeIcons[fix.type] || '💡';
        const nameInput = document.getElementById('input-fix-name');
        if (nameInput && document.activeElement !== nameInput) {
          nameInput.value = fix.name || `Ch.${selectedLightIdx + 1}`;
        }
        document.getElementById('chk-fix-on').checked = !!fix.on;
        document.getElementById('lbl-fix-on').textContent = fix.on ? 'ON' : 'OFF';

        ['ellipsoidal', 'fresnel', 'par', 'moving_spot', 'moving_wash', 'moving_beam', 'follow_spot', 'led_bar'].forEach(tk => {
          document.getElementById(`type-btn-${tk}`)?.classList.toggle('active', (fix.type || 'fresnel') === tk);
        });

        if (document.getElementById('chk-fix-frost')) document.getElementById('chk-fix-frost').checked = !!fix.frost;

        document.getElementById('follow-spot-panel')?.classList.toggle('hidden', fix.type !== 'follow_spot');
        if (document.getElementById('slider-follow-iris')) document.getElementById('slider-follow-iris').value = fix.iris ?? 65;
        if (document.getElementById('val-follow-iris')) document.getElementById('val-follow-iris').textContent = `${fix.iris ?? 65}%`;

        document.getElementById('led-bar-panel')?.classList.toggle('hidden', fix.type !== 'led_bar');
        ['all', 'odd', 'even', 'grad2', 'chase', 'splitLR'].forEach(lm => {
          document.getElementById(`led-mode-${lm}`)?.classList.toggle('active', (fix.ledCellMode || 'all') === lm);
        });
        if (document.getElementById('color-led-cell2')) document.getElementById('color-led-cell2').value = fix.color2 || '#38bdf8';

        const parPanel = document.getElementById('par-rotation-panel');
        if (parPanel) parPanel.classList.toggle('hidden', fix.type !== 'par');
        const parRot = Number(fix.parRot) || 0;
        if (document.getElementById('slider-par-rot')) document.getElementById('slider-par-rot').value = parRot;
        if (document.getElementById('val-par-rot')) document.getElementById('val-par-rot').textContent = `${parRot}° (${Math.abs(parRot) === 90 ? '세로타원' : parRot === 0 ? '가로타원' : '사선타원'})`;

        const supportsBlades = ['ellipsoidal', 'moving_spot', 'fresnel', 'par'].includes(fix.type);
        const shutterPanel = document.getElementById('ellipsoidal-shutter-panel');
        if (shutterPanel) shutterPanel.classList.toggle('hidden', !supportsBlades);
        const shTitle = document.getElementById('lbl-shutter-panel-title');
        if (shTitle) {
          if (fix.type === 'fresnel' || fix.type === 'par') shTitle.textContent = '🚪 프레넬/파캔 4날 반도어(Barn Door)';
          else if (fix.type === 'moving_spot') shTitle.textContent = '✂️ 무빙 프로파일 4날 셔터';
          else shTitle.textContent = '✂️ 엘립소이드 4날 셔터';
        }
        const sh = fix.shutter || { top: 0, bottom: 0, left: 0, right: 0 };
        document.getElementById('slider-shutter-top').value = sh.top || 0;
        document.getElementById('val-shutter-top').textContent = `${sh.top || 0}%`;
        document.getElementById('slider-shutter-bot').value = sh.bottom || 0;
        document.getElementById('val-shutter-bot').textContent = `${sh.bottom || 0}%`;
        document.getElementById('slider-shutter-left').value = sh.left || 0;
        document.getElementById('val-shutter-left').textContent = `${sh.left || 0}%`;
        document.getElementById('slider-shutter-right').value = sh.right || 0;
        document.getElementById('val-shutter-right').textContent = `${sh.right || 0}%`;
        const shRot = Number(fix.shutterRot) || 0;
        if (document.getElementById('slider-shutter-rot')) document.getElementById('slider-shutter-rot').value = shRot;
        if (document.getElementById('val-shutter-rot')) document.getElementById('val-shutter-rot').textContent = `${shRot}°`;

        const hasGoboSupport = fix.type === 'ellipsoidal' || fix.type === 'moving_spot' || fix.type === 'moving_beam';
        const opticsPanel = document.getElementById('moving-optics-panel');
        if (opticsPanel) opticsPanel.classList.toggle('hidden', !hasGoboSupport);
        document.getElementById('prism-control-box')?.classList.toggle('hidden', !(fix.type === 'moving_spot' || fix.type === 'moving_beam'));

        ['none', 'blinds', 'bars', 'leaves', 'breakup', 'grid'].forEach(gk => {
          document.getElementById(`gobo-btn-${gk}`)?.classList.toggle('active', (fix.gobo || 'none') === gk);
        });
        document.getElementById('slider-fix-focus').value = fix.focus ?? 85;
        document.getElementById('val-fix-focus').textContent = `${fix.focus ?? 85}%`;
        [1, 3, 6].forEach(pk => {
          document.getElementById(`prism-btn-${pk}`)?.classList.toggle('active', (fix.prism || 1) === pk);
        });

        ['A', 'B', 'center', 'free'].forEach(tk => {
          document.getElementById(`target-btn-${tk}`)?.classList.toggle('active', fix.target === tk);
        });
        const sp = Number(fix.spread) || 2.4;
        document.getElementById('slider-fix-spread').value = sp;
        document.getElementById('val-fix-spread').textContent = `${sp.toFixed(1)}m`;

        const fx = fix.fxType || 'none';
        document.getElementById('moving-only-fx-row')?.classList.toggle('hidden', !isMov);
        document.getElementById('lbl-fx-status').textContent = FX_LABELS[fx] || '고정';
        ['none', 'pump', 'color_pump', 'strobe', 'spin', 'sweep', 'wave'].forEach(fk => {
          document.getElementById(`fx-btn-${fk}`)?.classList.toggle('active', fx === fk);
        });

        const isColorPump = fx === 'color_pump';
        document.getElementById('color-pump-panel')?.classList.toggle('hidden', !isColorPump);
        if (document.getElementById('swatch-cp-1')) document.getElementById('swatch-cp-1').style.background = fix.color || '#fde68a';
        if (document.getElementById('color-fix-gel2')) document.getElementById('color-fix-gel2').value = fix.color2 || '#38bdf8';
        document.getElementById('cp-mode-bump')?.classList.toggle('active', (fix.colorPumpMode || 'bump') === 'bump');
        document.getElementById('cp-mode-fade')?.classList.toggle('active', fix.colorPumpMode === 'fade');

        document.getElementById('slider-fx-speed').value = fix.fxSpeed ?? 1.0;
        document.getElementById('val-fx-speed').textContent = `${Number(fix.fxSpeed ?? 1.0).toFixed(1)}x`;
        document.getElementById('slider-fx-amp').value = fix.fxAmp ?? 70;
        document.getElementById('val-fx-amp').textContent = `${fix.fxAmp ?? 70}%`;

        document.getElementById('color-fix-gel').value = fix.color || '#fde68a';
        const gelLbl = document.getElementById('lbl-gel-code');
        if (gelLbl) gelLbl.textContent = fix.gelLabel || fix.color || 'R02 앰버 (3200K)';
        const inten = fix.intensity ?? 95;
        document.getElementById('slider-fix-intensity').value = inten;
        document.getElementById('val-fix-intensity').textContent = `${inten}%`;
      }

      const flatChk = document.getElementById('chk-pawn-flat-mode');
      if (flatChk) flatChk.checked = s.flatPawnMode !== false;

      document.getElementById('color-coat-a').value = s.aCoat || '#e11d48';
      document.getElementById('select-hair-a').value = s.flatPawnMode !== false ? 'none' : (s.aHair || 'none');
      document.getElementById('select-gaze-a').value = s.aGaze || 'right';
      document.getElementById('slider-riser-a').value = s.riserA || 0;
      document.getElementById('val-riser-a').textContent = `${(s.riserA || 0).toFixed(1)}m`;
      document.getElementById('btn-sit-a').textContent = s.aSit ? '🪑 착석중' : '🧍 기립';
      ensureEmotionGrid('emo-grid-a', 'A', 'a');
      syncEmotionGrid('a', s.aEmo);

      document.getElementById('color-coat-b').value = s.bCoat || '#0284c7';
      document.getElementById('select-hair-b').value = s.flatPawnMode !== false ? 'none' : (s.bHair || 'none');
      document.getElementById('select-gaze-b').value = s.bGaze || 'left';
      document.getElementById('slider-riser-b').value = s.riserB || 0;
      document.getElementById('val-riser-b').textContent = `${(s.riserB || 0).toFixed(1)}m`;
      document.getElementById('btn-sit-b').textContent = s.bSit ? '🪑 착석중' : '🧍 기립';
      ensureEmotionGrid('emo-grid-b', 'B', 'b');
      syncEmotionGrid('b', s.bEmo);

      syncPawnAssetControlsUI();
      renderDecorPanel();
      document.getElementById('chk-depth-blur').checked = !!s.depthBlur;
      document.getElementById('chk-show-gizmo').checked = !!s.showGizmo;

      // Practical Lights Sync (Tab 3 & Advanced Track)
      if (document.getElementById('chk-prac-lamp')) document.getElementById('chk-prac-lamp').checked = !!s.practicalLampOn;
      if (document.getElementById('chk-prac-lantern')) document.getElementById('chk-prac-lantern').checked = !!s.practicalLanternOn;
      if (document.getElementById('chk-prac-neon')) document.getElementById('chk-prac-neon').checked = !!s.practicalNeonOn;
      if (document.getElementById('color-prac-neon')) document.getElementById('color-prac-neon').value = s.neonColor || '#f43f5e';
      if (document.getElementById('chk-prac-lamp-adv')) document.getElementById('chk-prac-lamp-adv').checked = !!s.practicalLampOn;
      if (document.getElementById('chk-prac-lantern-adv')) document.getElementById('chk-prac-lantern-adv').checked = !!s.practicalLanternOn;
      if (document.getElementById('chk-prac-neon-adv')) document.getElementById('chk-prac-neon-adv').checked = !!s.practicalNeonOn;
      if (document.getElementById('color-prac-neon-adv')) document.getElementById('color-prac-neon-adv').value = s.neonColor || '#f43f5e';

      ['whiteCanvas', 'trumanSky', 'noirAlley', 'crimsonCurtain', 'mistForest'].forEach(bp => {
        document.getElementById(`bg-btn-${bp}`)?.classList.toggle('active', !s.bgCustomUrl && (s.bgPreset || 'whiteCanvas') === bp);
      });
      document.getElementById('chk-prop-door').checked = !!s.doorOn;
      document.getElementById('chk-prop-table').checked = !!s.tableOn;
      document.getElementById('chk-prop-chairA').checked = !!s.chairAOn;
      document.getElementById('chk-prop-chairB').checked = !!s.chairBOn;
      document.getElementById('chk-prop-wall').checked = !!s.wallOn;
      document.getElementById('slider-door-open').value = s.doorOpen ?? 45;
      document.getElementById('val-door-open').textContent = `${s.doorOpen ?? 45}°`;
    }

    function recordUndoSnapshotIfChanged() {
      const curJson = JSON.stringify(stageState);
      if (lastCommittedJson && curJson !== lastCommittedJson) {
        undoStack.push(lastCommittedJson);
        if (undoStack.length > 25) undoStack.shift();
        redoStack = [];
      }
      lastCommittedJson = curJson;
      updateUndoRedoButtons();
    }

    function commitStageChanges() {
      recordUndoSnapshotIfChanged();
      syncUIFromState();
      renderDioramaStage();
      syncCurrentSlideState();
    }

    function setStageLightingMode(mode) {
      playTriggerSound('blackout');
      stageState.ambient = mode === 'white' ? 100 : 14;
      commitStageChanges();
    }

    function toggleWhiteVsBlackoutMode() {
      const isWhite = (stageState.ambient ?? 100) >= 80;
      setStageLightingMode(isWhite ? 'blackout' : 'white');
      showToast(isWhite ? '🌙 암전 조명 설계 모드' : '☀️ 흰색 기본 바탕 모드');
    }

    function onAmbientSliderChange() {
      stageState.ambient = parseInt(document.getElementById('slider-ambient').value, 10);
      commitStageChanges();
    }

    function onHazeSliderChange() {
      stageState.haze = parseInt(document.getElementById('slider-haze').value, 10);
      if (stageState.haze > 10 && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
    }

    function updateLightSystemFromUI() {
      stageState.showBeamGuide = document.getElementById('chk-show-beam-guide').checked;
      commitStageChanges();
    }

    function updatePracticalLightsFromUI() {
      playTriggerSound('click');
      stageState.practicalLampOn = !!document.getElementById('chk-prac-lamp')?.checked;
      stageState.practicalLanternOn = !!document.getElementById('chk-prac-lantern')?.checked;
      stageState.practicalNeonOn = !!document.getElementById('chk-prac-neon')?.checked;
      stageState.neonColor = document.getElementById('color-prac-neon')?.value || '#f43f5e';
      if ((stageState.practicalLampOn || stageState.practicalLanternOn || stageState.practicalNeonOn) && (stageState.ambient ?? 100) >= 80) {
        stageState.ambient = 14;
      }
      commitStageChanges();
    }

    function updateCycLightFromUI() {
      stageState.cycOn = document.getElementById('chk-cyc-on').checked;
      stageState.cycTopColor = document.getElementById('color-cyc-top').value;
      stageState.cycBotColor = document.getElementById('color-cyc-bot').value;
      stageState.cycIntensity = parseInt(document.getElementById('slider-cyc-intensity').value, 10);
      if (stageState.cycOn && (stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
    }

    function applyCycPreset(topCol, botCol, inten) {
      playTriggerSound('click');
      stageState.cycOn = true;
      stageState.cycTopColor = topCol;
      stageState.cycBotColor = botCol;
      stageState.cycIntensity = inten;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
    }

    function selectFixture(idx) {
      ensureLightsArray(stageState);
      if (idx >= 0 && idx < stageState.lights.length) {
        selectedLightIdx = idx;
        if (typeof noteEditFocus === 'function') noteEditFocus('light');   // Ctrl+C / X now follow this light
        syncUIFromState();
        renderDioramaStage();
      }
    }

    function blackoutAllFixtures() {
      playTriggerSound('blackout');
      ensureLightsArray(stageState);
      soloLightId = null;
      soloAreaCode = null;
      stageState.lights.forEach(f => { f.on = false; });
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 12;
      commitStageChanges();
      showToast('🌑 모든 조명 채널이 일괄 소등(Blackout)되었습니다.');
    }

    function addNewFixture() {
      playTriggerSound('click');
      ensureLightsArray(stageState);
      const nextNum = stageState.lights.length + 1;
      stageState.lights.push({
        id: 'L' + Date.now(),
        name: `Ch.${nextNum} 일반기`,
        groupId: activeGroupId || 'G1',
        coord: nextNum % 2 === 0 ? 'B1-R2' : 'B2-C',
        on: true,
        muted: false,
        type: 'fresnel',
        target: 'B',
        spread: 2.35,
        azimuth: 45,
        elevation: 'std45',
        color: '#fde68a',
        gelLabel: 'R02 앰버 (3200K)',
        color2: '#38bdf8',
        colorPumpMode: 'bump',
        intensity: 90,
        gobo: 'none',
        focus: 85,
        prism: 1,
        iris: 65,
        frost: false,
        ledCellMode: 'all',
        parRot: 0,
        shutterRot: 0,
        fxType: 'none',
        fxSpeed: 1.0,
        fxAmp: 70,
        fxPhase: 0,
        shutter: { top: 0, bottom: 0, left: 0, right: 0 }
      });
      selectedLightIdx = stageState.lights.length - 1;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
      showToast(`➕ [Ch.${nextNum} 일반기] 추가 완료.`);
    }

    function removeFixture(idx) {
      ensureLightsArray(stageState);
      if (stageState.lights.length <= 1) {
        showToast('최소 1개의 조명 채널은 유지되어야 합니다.');
        return;
      }
      const removed = stageState.lights.splice(idx, 1)[0];
      if (removed) selectedFixtureIds.delete(removed.id);
      selectedLightIdx = Math.max(0, Math.min(selectedLightIdx, stageState.lights.length - 1));
      commitStageChanges();
    }

    function toggleFixtureSolo(id) {
      playTriggerSound('click');
      soloAreaCode = null;
      soloLightId = soloLightId === id ? null : id;
      syncUIFromState();
      renderDioramaStage();
    }

    function toggleFixtureMute(idx) {
      playTriggerSound('click');
      const fix = stageState.lights[idx];
      if (!fix) return;
      fix.muted = !fix.muted;
      commitStageChanges();
    }

    function updateSelectedFixtureFromUI() {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      fix.on = document.getElementById('chk-fix-on').checked;
      fix.frost = !!document.getElementById('chk-fix-frost')?.checked;
      fix.spread = parseFloat(document.getElementById('slider-fix-spread').value);
      fix.color = document.getElementById('color-fix-gel').value;
      fix.gelLabel = fix.color;
      fix.intensity = parseInt(document.getElementById('slider-fix-intensity').value, 10);
      fix.parRot = parseInt(document.getElementById('slider-par-rot')?.value, 10) || 0;
      fix.focus = parseInt(document.getElementById('slider-fix-focus')?.value, 10) || 85;
      fix.iris = parseInt(document.getElementById('slider-follow-iris')?.value, 10) || 65;
      if (fix.type === 'led_bar') {
        fix.color2 = document.getElementById('color-led-cell2')?.value || '#38bdf8';
      } else {
        fix.color2 = document.getElementById('color-fix-gel2')?.value || '#38bdf8';
      }
      fix.fxSpeed = parseFloat(document.getElementById('slider-fx-speed')?.value) || 1.0;
      fix.fxAmp = parseInt(document.getElementById('slider-fx-amp')?.value, 10) || 70;
      fix.shutterRot = parseInt(document.getElementById('slider-shutter-rot')?.value, 10) || 0;
      fix.shutter = {
        top: parseInt(document.getElementById('slider-shutter-top').value, 10) || 0,
        bottom: parseInt(document.getElementById('slider-shutter-bot').value, 10) || 0,
        left: parseInt(document.getElementById('slider-shutter-left').value, 10) || 0,
        right: parseInt(document.getElementById('slider-shutter-right').value, 10) || 0
      };
      commitStageChanges();
    }

    function setFixtureType(type) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      const wasMoving = isMovingFixture(fix) || fix.type === 'led_bar';
      fix.type = type;
      const nowMoving = isMovingFixture(fix) || type === 'led_bar';

      if (!wasMoving && nowMoving && (!fix.color || fix.color.toLowerCase() === '#fde68a')) {
        fix.color = '#ffffff';
        fix.gelLabel = 'O/W 순백 (5600K)';
      } else if (wasMoving && !nowMoving && (!fix.color || fix.color.toLowerCase() === '#ffffff')) {
        fix.color = '#fde68a';
        fix.gelLabel = 'R02 앰버 (3200K)';
      }

      if (type === 'moving_beam') fix.spread = 0.95;
      else if (type === 'moving_spot' || type === 'ellipsoidal') fix.spread = 2.0;
      else if (type === 'follow_spot') {
        fix.coord = 'FOH2-C';
        fix.iris = fix.iris || 65;
      } else if (type === 'led_bar') {
        fix.coord = 'B6-C';
        fix.target = 'free';
        fix.focusX = 0;
        fix.focusZ = -0.78;
      }

      sanitizeFixtureProperties(fix);
      commitStageChanges();
    }

    function setFollowIrisPreset(val) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.iris = val;
      commitStageChanges();
    }

    function setLedCellMode(mode) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.ledCellMode = mode;
      commitStageChanges();
    }

    function setFixtureGobo(gobo) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.gobo = gobo;
      commitStageChanges();
    }

    function setFixturePrism(facets) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix || (fix.type !== 'moving_spot' && fix.type !== 'moving_beam')) return;
      playTriggerSound('click');
      fix.prism = facets;
      commitStageChanges();
    }

    function setFixtureFx(fx) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      if (!isMovingFixture(fix) && ['spin', 'sweep', 'wave'].includes(fx)) return;
      playTriggerSound('click');
      fix.fxType = fx;
      if (fx === 'spin' && (!fix.gobo || fix.gobo === 'none') && (fix.prism || 1) === 1) {
        fix.gobo = 'breakup';
      }
      if ((stageState.ambient ?? 100) >= 80 && fx !== 'none') stageState.ambient = 14;
      commitStageChanges();
    }

    function setColorPumpMode(mode) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.colorPumpMode = mode;
      commitStageChanges();
    }

    function applyColorPumpPair(c1, c2) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.color = c1;
      fix.color2 = c2;
      commitStageChanges();
    }

    function setFixturePhase(deg) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.fxPhase = deg;
      commitStageChanges();
    }

    function setFixtureBattenCoord(code) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.coord = code;
      fix.on = true;
      fix.muted = false;
      if ((stageState.ambient ?? 100) >= 80) stageState.ambient = 14;
      commitStageChanges();
    }

    function applyShutterPreset(preset) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      if (preset === 'corridor') {
        fix.shutter = { top: 10, bottom: 0, left: 32, right: 32 };
        fix.shutterRot = 0;
      } else if (preset === 'diagBox') {
        fix.shutter = { top: 20, bottom: 20, left: 26, right: 26 };
        fix.shutterRot = 30;
      } else {
        fix.shutter = { top: 0, bottom: 0, left: 0, right: 0 };
        fix.shutterRot = 0;
      }
      commitStageChanges();
    }

    function setFixtureTarget(target) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.target = target;
      if (target === 'free' && fix.focusX === undefined) {
        fix.focusX = 0.0;
        fix.focusZ = 0.15;
      }
      commitStageChanges();
    }

    function setFixtureColor(hex, label) {
      const fix = stageState.lights[selectedLightIdx];
      if (!fix) return;
      playTriggerSound('click');
      fix.color = hex;
      fix.gelLabel = label || hex;
      commitStageChanges();
    }

    function updateFromUI() {
      const s = stageState;
      s.flatPawnMode = document.getElementById('chk-pawn-flat-mode').checked;
      s.aCoat = document.getElementById('color-coat-a').value;
      s.aHair = s.flatPawnMode ? 'none' : document.getElementById('select-hair-a').value;
      s.aGaze = document.getElementById('select-gaze-a').value;
      s.riserA = parseFloat(document.getElementById('slider-riser-a').value) || 0;

      s.bCoat = document.getElementById('color-coat-b').value;
      s.bHair = s.flatPawnMode ? 'none' : document.getElementById('select-hair-b').value;
      s.bGaze = document.getElementById('select-gaze-b').value;
      s.riserB = parseFloat(document.getElementById('slider-riser-b').value) || 0;

      s.depthBlur = document.getElementById('chk-depth-blur').checked;
      s.showGizmo = document.getElementById('chk-show-gizmo').checked;

      s.doorOn = document.getElementById('chk-prop-door').checked;
      s.tableOn = document.getElementById('chk-prop-table').checked;
      s.chairAOn = document.getElementById('chk-prop-chairA').checked;
      s.chairBOn = document.getElementById('chk-prop-chairB').checked;
      s.wallOn = document.getElementById('chk-prop-wall').checked;
      s.doorOpen = parseInt(document.getElementById('slider-door-open').value, 10) || 0;
      commitStageChanges();
    }

    // ============================================================================
    // PAWN CONTROLS (who = 'A' | 'B' | extra pawn id 'xp-…')
    // ============================================================================
    function pawnDomKey(who) {
      return isMainPawnWho(who) ? String(who).toLowerCase() : String(who);
    }

    function pawnDisplayName(who) {
      return pawnGet(stageState, who, 'name') || (isMainPawnWho(who) ? PAWN_DEFAULT_NAMES[pawnDomKey(who)] : '인물');
    }

    function togglePawnSit(who) {
      playTriggerSound('click');
      if (who === 'A') {
        stageState.aSit = !stageState.aSit;
        if (stageState.aSit) {
          if (!stageState.chairAOn) {
            stageState.chairAOn = true;
            stageState.chairAX = stageState.ax;
            stageState.chairAZ = stageState.az - 0.02;
          } else {
            stageState.ax = stageState.chairAX;
            stageState.az = stageState.chairAZ + 0.02;
          }
        }
      } else if (who === 'B') {
        stageState.bSit = !stageState.bSit;
        if (stageState.bSit) {
          if (!stageState.chairBOn) {
            stageState.chairBOn = true;
            stageState.chairBX = stageState.bx;
            stageState.chairBZ = stageState.bz - 0.02;
          } else {
            stageState.bx = stageState.chairBX;
            stageState.bz = stageState.chairBZ + 0.02;
          }
        }
      } else {
        const p = findExtraPawn(stageState, who);
        if (!p) return;
        p.sit = !p.sit;
      }
      commitStageChanges();
    }

    function togglePawnFaceInvert(who) {
      playTriggerSound('click');
      pawnSet(stageState, who, 'inv', !pawnGet(stageState, who, 'inv'));
      commitStageChanges();
    }

    function setEmotion(who, emo) {
      playTriggerSound('click');
      stageState.flatPawnMode = false;
      pawnSet(stageState, who, 'emo', normalizeEmotionKey(emo));
      noteRecentEmotion(emo);           // → the 6 quick buttons of the selection HUD
      commitStageChanges();
    }

    // ---- 24-emotion button grid (grid-cols-6 → 4 rows × 6) ----
    const EMOTION_GRID_CLASS = 'grid grid-cols-6 gap-1';
    function buildEmotionGridButtonsHTML(who, dom) {
      return Object.keys(EMOTION_LABELS).map(em => `
        <button onclick="setEmotion('${who}','${em}')" id="emo-${dom}-${em}" title="${EMOTION_ICONS[em]} ${EMOTION_LABELS[em]}"
          class="emo-btn paper-btn py-0.5 px-0 rounded-lg font-bold leading-none flex flex-col items-center gap-0.5 ${['madness', 'furious'].includes(em) ? 'text-rose-700' : ''}"><span class="text-[13px] leading-none">${EMOTION_ICONS[em]}</span><span class="text-[9px] leading-none whitespace-nowrap">${EMOTION_LABELS[em]}</span></button>
      `).join('');
    }

    function ensureEmotionGrid(containerId, who, dom) {
      const grid = document.getElementById(containerId);
      if (!grid) return;
      if (grid.className !== EMOTION_GRID_CLASS) grid.className = EMOTION_GRID_CLASS;
      if (grid.childElementCount !== Object.keys(EMOTION_LABELS).length) grid.innerHTML = buildEmotionGridButtonsHTML(who, dom);
    }

    function syncEmotionGrid(dom, emo) {
      const cur = normalizeEmotionKey(emo || 'neutral');
      const lbl = document.getElementById(`lbl-emo-${dom}`);
      if (lbl) lbl.textContent = `${EMOTION_ICONS[cur]} ${EMOTION_LABELS[cur]}`;
      Object.keys(EMOTION_LABELS).forEach(em => {
        document.getElementById(`emo-${dom}-${em}`)?.classList.toggle('active', cur === em);
      });
    }

    // ============================================================================
    // CUSTOM PAWN IMAGE: UPLOAD, BACKGROUND + FLOOR-SHADOW REMOVAL, AUTO-TRIM,
    // PERMANENT LIBRARY (tooFarStage_pawnLib_v1) & CHARACTER PACK (.json) I/O
    // ============================================================================
    const PAWN_ASSET_MAX_SIDE = 480;
    const PAWN_BG_SEED_DELTA_E = 44;     // border seed pixels
    const PAWN_BG_DELTA_E = 40;          // flood propagation
    const PAWN_INK_LUMA_MAX = 48;
    const PAWN_SHADOW_CHROMA_MAX = 30;
    const PAWN_SHADOW_LUMA_OVER_BG = 22;
    const PAWN_NOISE_AREA_RATIO = 0.0035;
    const PAWN_TRIM_ALPHA = 40;
    const PAWN_TRIM_PAD = 2;
    const PAWN_PACK_FORMAT = 'tooFarStage-pawnPack';

    function loadImageFromFile(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = ev.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    // (2) outer flood fill  (3) connected achromatic floor-shadow fill  + noise cleanup + 1px feather
    // Returns the opaque bounding box (alpha > PAWN_TRIM_ALPHA) for auto-trim, or null.
    function removeOuterBackgroundFromImageData(imgData, w, h, opts = {}) {
      // Per-use thresholds (sticker props use ΔE 42 / 0.2 % noise); pawn defaults otherwise
      const BG_DE = opts.deltaE ?? PAWN_BG_DELTA_E;
      const BG_SEED_DE = opts.seedDeltaE ?? PAWN_BG_SEED_DELTA_E;
      const NOISE_RATIO = opts.noiseRatio ?? PAWN_NOISE_AREA_RATIO;
      const px = imgData.data;
      const total = w * h;
      const idxOf = (x, y) => y * w + x;

      const corners = [idxOf(0, 0), idxOf(w - 1, 0), idxOf(0, h - 1), idxOf(w - 1, h - 1)];
      let bgR = 0, bgG = 0, bgB = 0, bgA = 0;
      corners.forEach(i => { bgR += px[i * 4]; bgG += px[i * 4 + 1]; bgB += px[i * 4 + 2]; bgA += px[i * 4 + 3]; });
      bgR /= 4; bgG /= 4; bgB /= 4; bgA /= 4;
      const bgIsTransparent = bgA < 40;

      const colorDist = (i) => {
        const o = i * 4;
        if (bgIsTransparent) return px[o + 3] < 24 ? 0 : 999;
        const dr = px[o] - bgR, dg = px[o + 1] - bgG, db = px[o + 2] - bgB;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };
      const bgLum = bgIsTransparent ? 255 : 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
      const isBgLike = (i) => px[i * 4 + 3] < 24 || colorDist(i) <= BG_DE;
      const isBgSeedLike = (i) => px[i * 4 + 3] < 24 || colorDist(i) <= BG_SEED_DE;
      // Low-saturation grey floor shadow: lum > 48, sat < 30, never brighter than bgLum + 22
      const isShadowLike = (i) => {
        const o = i * 4;
        if (px[o + 3] < 24) return true;
        const r = px[o], g = px[o + 1], b = px[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        return luma > PAWN_INK_LUMA_MAX && chroma < PAWN_SHADOW_CHROMA_MAX && luma <= bgLum + PAWN_SHADOW_LUMA_OVER_BG;
      };

      const bgMask = new Uint8Array(total);
      const queue = new Int32Array(total);
      let qHead = 0, qTail = 0;
      const flood = (pred) => {
        while (qHead < qTail) {
          const i = queue[qHead++];
          const x = i % w, y = (i - x) / w;
          if (x > 0) { const n = i - 1; if (!bgMask[n] && pred(n)) { bgMask[n] = 1; queue[qTail++] = n; } }
          if (x < w - 1) { const n = i + 1; if (!bgMask[n] && pred(n)) { bgMask[n] = 1; queue[qTail++] = n; } }
          if (y > 0) { const n = i - w; if (!bgMask[n] && pred(n)) { bgMask[n] = 1; queue[qTail++] = n; } }
          if (y < h - 1) { const n = i + w; if (!bgMask[n] && pred(n)) { bgMask[n] = 1; queue[qTail++] = n; } }
        }
      };

      // Pass 1: outside-connected background seeded from every border pixel (seed ΔE <= 44, flood ΔE <= 40)
      const seed = (x, y) => {
        const i = idxOf(x, y);
        if (!bgMask[i] && isBgSeedLike(i)) { bgMask[i] = 1; queue[qTail++] = i; }
      };
      for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
      for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
      flood(isBgLike);

      // Pass 2: grey floor shadow connected to the removed area (not ink outline, chroma < 30)
      qHead = 0; qTail = 0;
      for (let i = 0; i < total; i++) if (bgMask[i]) queue[qTail++] = i;
      flood(isShadowLike);

      // Small isolated residue (< 0.35% of the image area): watermark / noise specks
      const compId = new Int32Array(total).fill(-1);
      const comps = [];
      for (let start = 0; start < total; start++) {
        if (bgMask[start] || compId[start] !== -1) continue;
        const cid = comps.length;
        let size = 0, minX = w, minY = h, maxX = 0, maxY = 0;
        qHead = 0; qTail = 0;
        queue[qTail++] = start;
        compId[start] = cid;
        while (qHead < qTail) {
          const i = queue[qHead++];
          const x = i % w, y = (i - x) / w;
          size++;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
          const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
          for (const n of nb) {
            if (n >= 0 && !bgMask[n] && compId[n] === -1) { compId[n] = cid; queue[qTail++] = n; }
          }
        }
        comps.push({ size, minX, minY, maxX, maxY });
      }
      let largest = -1, largestSize = 0;
      comps.forEach((c, i) => { if (c.size > largestSize) { largestSize = c.size; largest = i; } });
      const removeComp = comps.map((c, i) => i !== largest && c.size < total * NOISE_RATIO);
      for (let i = 0; i < total; i++) {
        if (!bgMask[i] && removeComp[compId[i]]) bgMask[i] = 1;
      }

      // Apply alpha: removed = 0, 1px boundary = semi-transparent feather
      for (let i = 0; i < total; i++) {
        const o = i * 4 + 3;
        if (bgMask[i]) { px[o] = 0; continue; }
        const x = i % w, y = (i - x) / w;
        let touchesBg = false;
        for (let dy = -1; dy <= 1 && !touchesBg; dy++) {
          for (let dx = -1; dx <= 1 && !touchesBg; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && bgMask[idxOf(nx, ny)]) touchesBg = true;
          }
        }
        if (touchesBg) {
          const soft = isShadowLike(i) || colorDist(i) < BG_DE * 2;
          px[o] = Math.round(px[o] * (soft ? 0.5 : 0.8));
        }
      }

      // (4) Opaque bounding box for auto-trim
      let tMinX = w, tMinY = h, tMaxX = -1, tMaxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (px[(y * w + x) * 4 + 3] > PAWN_TRIM_ALPHA) {
            if (x < tMinX) tMinX = x; if (x > tMaxX) tMaxX = x;
            if (y < tMinY) tMinY = y; if (y > tMaxY) tMaxY = y;
          }
        }
      }
      if (tMaxX < 0) return null;
      return {
        minX: Math.max(0, tMinX - PAWN_TRIM_PAD), minY: Math.max(0, tMinY - PAWN_TRIM_PAD),
        maxX: Math.min(w - 1, tMaxX + PAWN_TRIM_PAD), maxY: Math.min(h - 1, tMaxY + PAWN_TRIM_PAD)
      };
    }

    async function processPawnImageFile(file) {
      return processPawnImageElement(await loadImageFromFile(file));
    }

    // Single-pawn pipeline on an already loaded <img>: resize (480) → bg/shadow removal → auto-trim
    async function processPawnImageElement(img) {
      const ratio = Math.min(1, PAWN_ASSET_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * ratio));
      const h = Math.max(1, Math.round(img.naturalHeight * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      const rawDataUrl = canvas.toDataURL('image/png');
      const imgData = ctx.getImageData(0, 0, w, h);
      const bbox = removeOuterBackgroundFromImageData(imgData, w, h);
      ctx.putImageData(imgData, 0, 0);
      if (!bbox) return { rawDataUrl, dataUrl: canvas.toDataURL('image/png'), trimmed: false };
      const cw = bbox.maxX - bbox.minX + 1;
      const ch = bbox.maxY - bbox.minY + 1;
      const crop = document.createElement('canvas');
      crop.width = cw;
      crop.height = ch;
      crop.getContext('2d').drawImage(canvas, bbox.minX, bbox.minY, cw, ch, 0, 0, cw, ch);
      return { rawDataUrl, dataUrl: crop.toDataURL('image/png'), trimmed: true };
    }

    // ---- Wooden-face mask (hair occlusion) --------------------------------------------
    const FACE_MASK_CHROMA_DIST = 0.088;   // × toleranceFactor
    const FACE_MASK_MIN_LUMA = 50;
    const FACE_MASK_SEED_RADIUS = 8;
    const FACE_MASK_DILATE_PX = 2;
    const FACE_MASK_OPAQUE_ALPHA = 40;

    function loadImageFromUrl(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    }

    // Same-resolution black/white mask of the wooden skin connected to (faceX, faceY).
    // Normalised chromaticity (rN, gN, bN) distance <= 0.088 × toleranceFactor, lum > 50 and a warm-wood
    // channel order (R >= G − 8, G >= B − 4) drive a 4-way BFS; the result is dilated by 2 px inside
    // opaque pixels. White = exposed wooden face, black = hair / costume / background. PNG data URL or null.
    // "Safe silhouette" mask: the pawn's own opaque outline (alpha > 100) shrunk 2 px inward.
    // A face masked by it can never vanish, yet never spills into the air around the head.
    const SAFE_MASK_ALPHA = 100;
    const SAFE_MASK_ERODE_PX = 2;
    const FRONT_MASK_MIN_RATIO = 0.03;     // wood BFS covering < 3 % of the opaque pixels = failed extraction

    function buildSilhouetteMaskDataUrl(px, w, h, erode = SAFE_MASK_ERODE_PX) {
      const total = w * h;
      const sil = new Uint8Array(total);
      for (let i = 0; i < total; i++) sil[i] = px[i * 4 + 3] > SAFE_MASK_ALPHA ? 1 : 0;
      const offs = [];
      for (let dy = -erode; dy <= erode; dy++) for (let dx = -erode; dx <= erode; dx++) if (dx * dx + dy * dy <= erode * erode) offs.push([dx, dy]);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const c = cv.getContext('2d');
      const md = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          let on = sil[i] === 1;
          if (on) {
            for (const [dx, dy] of offs) {
              const nx = x + dx, ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h || !sil[ny * w + nx]) { on = false; break; }
            }
          }
          const v = on ? 255 : 0;
          md.data[i * 4] = v; md.data[i * 4 + 1] = v; md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255;
        }
      }
      c.putImageData(md, 0, 0);
      const out = document.createElement('canvas');
      out.width = w; out.height = h;
      const o = out.getContext('2d');
      o.fillStyle = '#000';
      o.fillRect(0, 0, w, h);
      o.filter = 'blur(0.6px)';
      o.drawImage(cv, 0, 0);
      return out.toDataURL('image/png');
    }

    async function generateWoodFaceMask(dataUrl, faceX, faceY, toleranceFactor = 1.0, viewType = 'front') {
      if (!dataUrl) return null;
      const img = await loadImageFromUrl(dataUrl);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) return null;
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, w, h).data;

      // Side views: blonde / brown hair is too close to the wood colour for a colour BFS — use the
      // eroded silhouette so a profile expression is never erased
      // 3/4 views (Phase 6.5) use the same safe silhouette mask
      if (['left', 'right', 'frontLeft', 'frontRight'].includes(viewType)) return buildSilhouetteMaskDataUrl(px, w, h);

      // Pawn-local face point → normalized box (u, v) → image pixel (honours xMidYMax meet letterboxing)
      const u = faceX / 124 + 0.5;
      const v = (faceY - 8) / 148 + 1.0;
      const k = Math.min(124 / w, 148 / h);
      const offX = (124 - w * k) / 2;
      const offY = 148 - h * k;
      const sx = Math.max(0, Math.min(w - 1, Math.round((u * 124 - offX) / k)));
      const sy = Math.max(0, Math.min(h - 1, Math.round((v * 148 - offY) / k)));

      const luma = (i) => 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
      const alpha = (i) => px[i * 4 + 3];
      const isWarmWood = (i) => {
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
        return r >= g - 8 && g >= b - 4;
      };

      // Seed correction: if it lands on ink / hair / transparency, take the brightest warm wood pixel within 8 px
      let seed = sy * w + sx;
      if (alpha(seed) < 128 || luma(seed) <= FACE_MASK_MIN_LUMA || !isWarmWood(seed)) {
        let best = -1, bestScore = -Infinity;
        const R = FACE_MASK_SEED_RADIUS;
        for (let dy = -R; dy <= R; dy++) {
          for (let dx = -R; dx <= R; dx++) {
            if (dx * dx + dy * dy > R * R) continue;
            const x = sx + dx, y = sy + dy;
            if (x < 0 || y < 0 || x >= w || y >= h) continue;
            const i = y * w + x;
            if (alpha(i) < 128 || !isWarmWood(i)) continue;
            const L = luma(i);
            if (L <= FACE_MASK_MIN_LUMA) continue;
            const warmth = px[i * 4] - px[i * 4 + 2];
            const score = L + warmth * 0.8;
            if (score > bestScore) { bestScore = score; best = i; }
          }
        }
        if (best < 0) return buildSilhouetteMaskDataUrl(px, w, h);   // no wood found → safe fallback
        seed = best;
      }
      const chroma = (i) => {
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
        const sum = Math.max(1, r + g + b);
        return [r / sum, g / sum, b / sum];
      };
      const [sR, sG, sB] = chroma(seed);
      const tol = FACE_MASK_CHROMA_DIST * Math.max(0.6, Math.min(1.6, Number(toleranceFactor) || 1));

      const total = w * h;
      const inFace = new Uint8Array(total);
      const queue = new Int32Array(total);
      let qh = 0, qt = 0;
      const ok = (i) => {
        if (alpha(i) < 128) return false;
        if (luma(i) <= FACE_MASK_MIN_LUMA) return false;
        if (!isWarmWood(i)) return false;
        const [rN, gN, bN] = chroma(i);
        return Math.hypot(rN - sR, gN - sG, bN - sB) <= tol;
      };
      inFace[seed] = 1;
      queue[qt++] = seed;
      while (qh < qt) {
        const i = queue[qh++];
        const x = i % w, y = (i - x) / w;
        const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
        for (const n of nb) {
          if (n >= 0 && !inFace[n] && ok(n)) { inFace[n] = 1; queue[qt++] = n; }
        }
      }

      const maskCv = document.createElement('canvas');
      maskCv.width = w;
      maskCv.height = h;
      const mctx = maskCv.getContext('2d');
      // 2 px dilation, restricted to opaque pixels (covers the anti-aliased rim of the face)
      const grown = new Uint8Array(inFace);
      const D = FACE_MASK_DILATE_PX;
      for (let i = 0; i < total; i++) {
        if (!inFace[i]) continue;
        const x = i % w, y = (i - x) / w;
        for (let dy = -D; dy <= D; dy++) {
          for (let dx = -D; dx <= D; dx++) {
            if (dx * dx + dy * dy > D * D) continue;
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const n = ny * w + nx;
            if (!grown[n] && alpha(n) > FACE_MASK_OPAQUE_ALPHA) grown[n] = 1;
          }
        }
      }

      // Guard: a wood region under 3 % of the opaque pixels means the BFS failed (hair-coloured wood,
      // wrong seed…) — fall back to the safe silhouette instead of erasing the whole expression
      let opaque = 0, white = 0;
      for (let i = 0; i < total; i++) { if (alpha(i) > SAFE_MASK_ALPHA) opaque++; if (grown[i]) white++; }
      if (opaque > 0 && white / opaque < FRONT_MASK_MIN_RATIO) return buildSilhouetteMaskDataUrl(px, w, h);

      const md = mctx.createImageData(w, h);
      for (let i = 0; i < total; i++) {
        const c = grown[i] ? 255 : 0;
        md.data[i * 4] = c; md.data[i * 4 + 1] = c; md.data[i * 4 + 2] = c; md.data[i * 4 + 3] = 255;
      }
      mctx.putImageData(md, 0, 0);

      // Soften the stair-stepped edge
      const outCv = document.createElement('canvas');
      outCv.width = w;
      outCv.height = h;
      const octx = outCv.getContext('2d');
      octx.fillStyle = '#000';
      octx.fillRect(0, 0, w, h);
      octx.filter = 'blur(0.6px)';
      octx.drawImage(maskCv, 0, 0);
      return outCv.toDataURL('image/png');
    }

    // ---- Exposed wooden-face centroid & size auto-detection ---------------------------
    // Front: largest 4-connected warm-wood blob in the head band (y 13–36 % · x 22–78 %), so a beige
    // uniform or the pedestal is never taken for the face. 3/4 & side: head-silhouette rim anchors.
    // Size: head width in rendered SVG units / 56, clamped 0.68–0.84.
    // Returns { faceX, faceY, faceScale, headTurn } in pawn SVG space (box -62, -140, 124 × 148) or null.
    async function autoDetectWoodFacePlacement(dataUrl, viewType = 'front') {
      if (!dataUrl) return null;
      const img = await loadImageFromUrl(dataUrl);
      const W = img.naturalWidth, H = img.naturalHeight;
      if (!W || !H) return null;
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, W, H).data;

      // The renderer draws the PNG in the box (-62, -140, 124 × 148) with preserveAspectRatio
      // "xMidYMax meet": scaled by fitScale, centred horizontally, feet on the box bottom (y = +8).
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const fitScale = Math.min(124 / W, 148 / H);
      const renderedW = W * fitScale;
      const renderedH = H * fitScale;
      const renderedTop = 8 - renderedH;
      const toSvgX = (pxX) => (pxX / W - 0.5) * renderedW;
      const toSvgY = (pxY) => renderedTop + (pxY / H) * renderedH;

      // Head silhouette rim (median opaque extent of the head band) → head width in SVG units.
      // Silhouette, not colour: blonde / brown hair reads as "wood" and dragged anchors sideways.
      const mins = [], maxs = [];
      for (let y = Math.floor(0.14 * H); y < Math.floor(0.36 * H); y++) {
        let mn = -1, mx = -1;
        for (let x = 0; x < W; x++) {
          if (px[(y * W + x) * 4 + 3] > 100) { if (mn < 0) mn = x; mx = x; }
        }
        if (mn >= 0) { mins.push(mn); maxs.push(mx); }
      }
      if (!mins.length) return null;
      const median = (arr) => { const a = [...arr].sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; };
      const headMinX = median(mins), headMaxX = median(maxs);
      const headW = Math.max(10, headMaxX - headMinX);
      const headWSvg = (headW / W) * renderedW;
      // Expression size follows the head bead, capped so a small full-body head never gets a huge face
      const autoScale = clamp(Number((headWSvg / 56).toFixed(2)), 0.68, 0.84);
      const headMidY = H * 0.245;   // eyes at the face centre, mouth inside the chin

      // 3/4 views: two eyes, anchored 36 % of the head width in from the front rim, head turned ±0.18
      if (viewType === 'frontLeft' || viewType === 'frontRight') {
        const isR = viewType === 'frontRight';
        const cx = isR ? headMaxX - headW * 0.36 : headMinX + headW * 0.36;
        return {
          faceX: clamp(Math.round(toSvgX(cx)), -16, 16),
          faceY: clamp(Math.round(toSvgY(headMidY)), -118, -94),
          faceScale: Number((autoScale * 0.96).toFixed(2)),
          headTurn: isR ? QUARTER_VIEW_HEAD_TURN : -QUARTER_VIEW_HEAD_TURN
        };
      }
      // Side profiles: front rim anchor (20 % of the head width in)
      if (viewType === 'left' || viewType === 'right') {
        const cx = viewType === 'right' ? headMaxX - headW * 0.20 : headMinX + headW * 0.20;
        return {
          faceX: clamp(Math.round(toSvgX(cx)), -22, 22),
          faceY: clamp(Math.round(toSvgY(headMidY)), -118, -94),
          faceScale: Number((autoScale * 0.95).toFixed(2)),
          headTurn: 0
        };
      }

      // Front: centroid of the largest warm-wood blob in the upper head band
      const x0 = Math.floor(0.22 * W), x1 = Math.ceil(0.78 * W);
      const y0 = Math.floor(0.13 * H), y1 = Math.ceil(0.36 * H);
      const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
      const isSkin = (x, y) => {
        const o = (y * W + x) * 4;
        const r = px[o], g = px[o + 1], b = px[o + 2], a = px[o + 3];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        return a > 120 && lum > 54 && r >= g - 6 && g >= b - 4 && r - b >= 16;
      };

      const skin = new Uint8Array(bw * bh);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isSkin(x, y)) skin[(y - y0) * bw + (x - x0)] = 1;

      const seen = new Uint8Array(bw * bh);
      const queue = new Int32Array(bw * bh);
      let best = null;
      for (let start = 0; start < skin.length; start++) {
        if (!skin[start] || seen[start]) continue;
        let qh = 0, qt = 0, n = 0, sx = 0, sy = 0, mnX = bw, mxX = -1, mnY = bh, mxY = -1;
        seen[start] = 1;
        queue[qt++] = start;
        while (qh < qt) {
          const i = queue[qh++];
          const lx = i % bw, ly = (i - lx) / bw;
          n++; sx += lx; sy += ly;
          if (lx < mnX) mnX = lx; if (lx > mxX) mxX = lx;
          if (ly < mnY) mnY = ly; if (ly > mxY) mxY = ly;
          if (lx > 0 && skin[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; queue[qt++] = i - 1; }
          if (lx < bw - 1 && skin[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; queue[qt++] = i + 1; }
          if (ly > 0 && skin[i - bw] && !seen[i - bw]) { seen[i - bw] = 1; queue[qt++] = i - bw; }
          if (ly < bh - 1 && skin[i + bw] && !seen[i + bw]) { seen[i + bw] = 1; queue[qt++] = i + bw; }
        }
        if (!best || n > best.n) best = { n, cx: x0 + sx / n, cy: y0 + sy / n, minX: x0 + mnX, maxX: x0 + mxX, minY: y0 + mnY, maxY: y0 + mxY };
      }
      if (!best || best.n < 24) return null;

      // Hair mistaken for wood drags the centroid down: keep it in the face-centre band
      const cx = best.cx;
      const cy = clamp(best.cy, 0.21 * H, 0.26 * H);
      const sx = toSvgX(cx);
      return {
        faceX: Math.abs(sx) <= 2 ? 0 : clamp(Math.round(sx), -12, 12),
        faceY: clamp(Math.round(toSvgY(cy)) - 2, -118, -94),
        faceScale: autoScale,
        headTurn: 0
      };
    }

    // Long / generator file names ("Gemini_Generated_Image_…") → short role name ('인물 N')
    function makeShortPawnNameFromFile(fileName) {
      const base = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
      const generic = /^(gemini|chatgpt|dall|midjourney|image|img|photo|screenshot|스크린샷|download|untitled|제목)/i.test(base);
      if (base && !generic && [...base].length <= 8) return base;
      const used = new Set([
        ...Object.values(globalPawnLibrary).map(a => a.name),
        ...getAllPawnWhos().map(w => pawnGet(stageState, w, 'name'))
      ]);
      let n = 1;
      while (used.has(`인물 ${n}`)) n++;
      return `인물 ${n}`;
    }

    // [🎯 얼굴 자동정렬] — re-centre an already uploaded character and re-extract its mask
    async function autoAlignPawnFace(who, silent = false) {
      const entry = getPawnAssetFor(stageState, who);
      if (!entry) return;
      if (!silent) playTriggerSound('click');
      // Every view in one click: side views first (front-rim anchor + safe silhouette mask), then the front
      let sidesDone = 0;
      for (const kind of ['left', 'right', 'frontLeft', 'frontRight']) {
        if (entry.views?.[kind] && await realignSideView(entry, kind)) sidesDone++;
      }
      const sideNote = sidesDone ? ` · 측면·반측면 ${sidesDone}면 재정렬` : '';
      let place = null;
      try { place = await autoDetectWoodFacePlacement(entry.dataUrl, 'front'); } catch (e) { place = null; }
      if (!place) {
        if (!silent) showToast(`⚠️ 머리 구역에서 앞면 원목 얼굴을 찾지 못했습니다${sideNote}. 미리보기에서 나무 머리를 직접 클릭해 맞춰 주세요.`);
        return;
      }
      // Detection runs on the unflipped PNG; a flipped pawn mirrors the horizontal values
      const flip = !!pawnGet(stageState, who, 'imgFlip');
      pawnSet(stageState, who, 'headTurn', clampPawnRigValue('headTurn', flip ? -place.headTurn : place.headTurn));
      // Characters uploaded with the old wide mouth gap: tidy it so open mouths stay inside the chin
      const tidyMouth = (Number(pawnGet(stageState, who, 'mouthGap')) || 0) > 0.80;
      if (tidyMouth) pawnSet(stageState, who, 'mouthGap', 0.74);
      syncLibraryPresetFromPawn(who, tidyMouth ? ['headTurn', 'mouthGap'] : ['headTurn']);
      commitFaceAim(who, flip ? -place.faceX : place.faceX, place.faceY, place.faceScale, true);
      // Front is final now: 3/4 and side views take its height / size (3/4 X = front ± 5)
      const live = globalPawnLibrary[entry.id] || entry;
      syncAllViewFacesToFront(live);
      savePawnLibraryNow();
      renderDioramaStage();
      if (!silent) showToast(`🎯 원목 얼굴 정중앙으로 자동정렬했습니다 (앞면 X ${flip ? -place.faceX : place.faceX} · Y ${place.faceY} · ${Math.round(place.faceScale * 100)}%${tidyMouth ? ' · 입 간격 0.74' : ''}${sideNote}).`);
    }

    // ---- Side-view anchor v2 (front-rim + safe silhouette mask) --------------------------
    // ViewData keeps no version field, so upgraded side images are remembered in their own key
    const SIDE_ANCHOR_V2_KEY = 'tooFarStage_sideAnchorV2';
    let sideAnchorV2Set = null;
    function sideViewKey(kind, dataUrl) {
      return `${kind}:${(dataUrl || '').length}:${(dataUrl || '').slice(-32)}`;
    }
    function loadSideAnchorSet() {
      if (sideAnchorV2Set) return sideAnchorV2Set;
      try { sideAnchorV2Set = new Set(JSON.parse(localStorage.getItem(SIDE_ANCHOR_V2_KEY) || '[]')); } catch (e) { sideAnchorV2Set = new Set(); }
      return sideAnchorV2Set;
    }
    function markSideViewUpgraded(_assetId, kind, dataUrl) {
      const set = loadSideAnchorSet();
      set.add(sideViewKey(kind, dataUrl));
      try { localStorage.setItem(SIDE_ANCHOR_V2_KEY, JSON.stringify([...set])); } catch (e) {}
    }
    // Renderer asks this before applying a side view's stored mask (old colour-BFS masks may be black)
    function isSideViewMaskTrusted(kind, dataUrl) {
      return loadSideAnchorSet().has(sideViewKey(kind, dataUrl));
    }

    // Every face view shares the front's height and size, so turning front ↔ 3/4 ↔ side never drops
    // or resizes the face. 3/4: front X ± 5 and head turn ± 0.10. Side: its own rim-based X is kept
    // (the renderer limits it to front X ± 10…16).
    const QUARTER_SYNC_DX = 5;
    const QUARTER_SYNC_HEAD_TURN = 0.10;
    function syncViewFaceToFront(asset, kind) {
      const v = asset?.views?.[kind];
      if (!v || PAWN_BACK_VIEW_KINDS.includes(kind)) return;
      v.faceY = clampPawnFaceY(asset.faceY);
      v.faceScale = clampPawnFaceScale(asset.faceScale);
      if (kind === 'frontRight' || kind === 'frontLeft') {
        const sign = kind === 'frontRight' ? 1 : -1;
        v.faceX = clampPawnFaceX((Number(asset.faceX) || 0) + sign * QUARTER_SYNC_DX);
        v.headTurn = sign * QUARTER_SYNC_HEAD_TURN;
      } else {
        v.headTurn = 0;
      }
    }
    function syncAllViewFacesToFront(asset) {
      if (!asset?.views) return;
      ['frontRight', 'frontLeft', 'right', 'left'].forEach(k => syncViewFaceToFront(asset, k));
    }

    async function realignSideView(asset, kind) {
      const v = asset?.views?.[kind];
      if (!v?.dataUrl) return false;
      let sp = null;
      try { sp = await autoDetectWoodFacePlacement(v.dataUrl, kind); } catch (e) { sp = null; }
      if (sp) v.faceX = sp.faceX;
      // faceY / faceScale (and the 3/4 X / head turn) always follow the front view
      syncViewFaceToFront(asset, kind);
      let mask = null;
      try { mask = await generateWoodFaceMask(v.dataUrl, v.faceX, v.faceY, asset.toleranceFactor, kind); } catch (e) { mask = null; }
      if (mask) v.faceMaskUrl = mask;
      markSideViewUpgraded(asset.id, kind, v.dataUrl);
      savePawnLibrary();
      renderDioramaStage();
      getAllPawnWhos().forEach(w => { if (pawnGet(stageState, w, 'assetId') === asset.id) updateFaceAimer(w); });
      return !!sp;
    }

    // Characters saved before v2: their side views are re-anchored once, automatically, when first shown
    const sideUpgradeJobs = new Set();
    function ensureSideViewsUpgraded(asset) {
      if (!asset?.views) return;
      ['left', 'right'].forEach(kind => {
        const v = asset.views[kind];
        const job = `${asset.id}:${kind}`;
        if (!v?.dataUrl || isSideViewMaskTrusted(kind, v.dataUrl) || sideUpgradeJobs.has(job)) return;
        sideUpgradeJobs.add(job);
        realignSideView(asset, kind).finally(() => sideUpgradeJobs.delete(job));
      });
    }

    // Regenerate an asset's face mask; stale async results (older aim positions) are discarded.
    const faceMaskJobs = {};
    function scheduleFaceMaskRefresh(entry, fx, fy, delay = 0, tolerance = null, force = false) {
      if (!entry || !entry.dataUrl) return;
      const tol = clampPawnRigValue('toleranceFactor', tolerance ?? entry.toleranceFactor);
      const job = faceMaskJobs[entry.id] || (faceMaskJobs[entry.id] = { token: 0, sig: '', timer: null });
      const sig = `${fx}|${fy}|${tol}|${entry.dataUrl.length}`;
      if (job.sig === sig && !force) return;
      job.sig = sig;
      const token = ++job.token;
      clearTimeout(job.timer);
      job.timer = setTimeout(async () => {
        let url = null;
        try { url = await generateWoodFaceMask(entry.dataUrl, fx, fy, tol); } catch (e) { url = null; }
        if (token !== job.token) return;
        const live = globalPawnLibrary[entry.id];
        if (!live) return;
        live.faceMaskUrl = url;
        live.toleranceFactor = tol;
        savePawnLibrary();
        renderDioramaStage();
        getAllPawnWhos().forEach(w => { if (pawnGet(stageState, w, 'assetId') === entry.id) updateFaceAimer(w); });
        if (force) showToast(url ? `🔄 [${live.name}] 원목 얼굴 마스크를 다시 추출했습니다 (감도 ${tol.toFixed(2)}).` : '⚠️ 클릭한 위치에서 원목 얼굴을 찾지 못했습니다. 미리보기에서 나무 머리 중앙을 다시 클릭해 보세요.');
      }, delay);
    }

    function forceFaceMaskRefresh(who) {
      const entry = getPawnAssetFor(stageState, who);
      if (!entry) return;
      playTriggerSound('click');
      scheduleFaceMaskRefresh(entry, pawnGet(stageState, who, 'faceX'), pawnGet(stageState, who, 'faceY'), 0, pawnGet(stageState, who, 'toleranceFactor'), true);
    }

    // '머리칼 가림' checkbox, injected next to '😊 표정 합성' (index.html stays untouched)
    function ensureHairMaskToggle(who) {
      const dom = pawnDomKey(who);
      if (document.getElementById(`chk-pawn-hairmask-${dom}`)) return;
      const overlayLabel = document.getElementById(`chk-pawn-overlay-${dom}`)?.closest('label');
      if (!overlayLabel) return;
      const lbl = document.createElement('label');
      lbl.className = overlayLabel.className;
      lbl.title = '원목 얼굴 밖(앞머리·머리카락)으로 나간 표정을 머리칼 뒤로 숨깁니다';
      lbl.innerHTML = `<input id="chk-pawn-hairmask-${dom}" type="checkbox" checked onchange="updatePawnAssetFromUI('${who}')" class="accent-amber-600" /><span>머리칼 가림</span>`;
      overlayLabel.after(lbl);
      overlayLabel.parentElement?.classList.add('flex-wrap', 'gap-y-1');
    }

    function isDefaultPawnName(name) {
      return !name || /^말\s*[A-Z0-9]+$/.test(String(name).trim());
    }

    async function ingestPawnImageFile(who, file, forceSheet = false) {
      if (!file || !/^image\//.test(file.type)) {
        showToast('이미지 파일(PNG/JPG/WebP)만 업로드할 수 있습니다.');
        return;
      }
      if (!isMainPawnWho(who) && !findExtraPawn(stageState, who)) return;
      try {
        const img = await loadImageFromFile(file);
        // Wide turnaround sheet (w/h ≥ 1.50 or the 🎞️ button) → 1·4·8-view auto detection + split.
        // A wide image that turns out to hold a single figure falls through to the 1-image pipeline.
        if (forceSheet || img.naturalWidth / Math.max(1, img.naturalHeight) >= TURNAROUND_SHEET_RATIO) {
          if (await ingestTurnaroundSheet(who, img, file.name, forceSheet)) return;
        }
        showToast('🪄 외형 이미지 처리 중 (배경·바닥 그림자 투명화 + 자동 크롭)...');
        const { rawDataUrl, dataUrl } = await processPawnImageElement(img);
        const id = 'pawn-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const s = stageState;
        const curName = pawnGet(s, who, 'name');
        const name = isDefaultPawnName(curName) ? makeShortPawnNameFromFile(file.name) : curName;
        // Face placement is detected from the exposed wooden face (falls back to the symmetric defaults)
        let place = null;
        try { place = await autoDetectWoodFacePlacement(dataUrl); } catch (e) { place = null; }
        const entry = normalizePawnLibraryEntry({
          id, name, dataUrl, rawDataUrl,
          scale: pawnGet(s, who, 'imgScale') ?? 1.0,
          imgFlip: false,
          hairMask: true,
          ...PAWN_RIG_DEFAULTS,
          faceX: place ? place.faceX : PAWN_FACE_X_DEFAULT,
          faceY: place ? place.faceY : PAWN_FACE_Y_DEFAULT,
          faceScale: place ? place.faceScale : PAWN_FACE_SCALE_DEFAULT,
          headTurn: place ? place.headTurn : PAWN_RIG_DEFAULTS.headTurn,
          faceStyle: pawnGet(s, who, 'faceStyle') || PAWN_RIG_DEFAULTS.faceStyle,
          faceSchema: PAWN_FACE_SCHEMA
        });
        globalPawnLibrary[id] = entry;
        savePawnLibraryNow();
        applyPawnLibraryEntryToPawn(who, entry);
        pawnSet(s, who, 'gaze', 'front');   // new look starts with eyes centred (정면 고정)
        playTriggerSound('click');
        commitStageChanges();
        scheduleFaceMaskRefresh(entry, entry.faceX, entry.faceY, 0, entry.toleranceFactor);
        ensureAutoWoodBackplate(entry);     // 1-image pawn: wooden backplate for the back view
        showToast(place
          ? `📁 [${entry.name}] 외형을 저장하고 원목 얼굴 정중앙(X ${entry.faceX} · Y ${entry.faceY} · ${Math.round(entry.faceScale * 100)}%)에 표정을 자동정렬했습니다.`
          : `📁 [${entry.name}] 외형을 저장했습니다. 얼굴을 자동으로 찾지 못했으니 미리보기에서 나무 머리를 클릭해 맞춰 주세요.`);
      } catch (err) {
        showToast('이미지를 불러오지 못했습니다.');
      }
    }

    function applyPawnLibraryEntryToPawn(who, entry) {
      const s = stageState;
      pawnSet(s, who, 'assetId', entry.id);
      pawnSet(s, who, 'name', entry.name);
      pawnSet(s, who, 'faceX', clampPawnFaceX(entry.faceX));
      pawnSet(s, who, 'faceY', clampPawnFaceY(entry.faceY));
      pawnSet(s, who, 'faceScale', clampPawnFaceScale(entry.faceScale));
      pawnSet(s, who, 'imgScale', clampPawnScale(entry.scale));
      pawnSet(s, who, 'imgFlip', !!entry.imgFlip);
      pawnSet(s, who, 'hairMask', entry.hairMask !== false);
      const rig = normalizePawnRig(entry);
      PAWN_RIG_KEYS.forEach(k => pawnSet(s, who, k, rig[k]));
    }

    // ============================================================================
    // PHASE 6 — 4-VIEW TURNAROUND SHEET, AUTO WOODEN BACKPLATE & BODY FACING
    // ============================================================================
    const TURNAROUND_SHEET_RATIO = 1.50;
    const TURNAROUND_MAX_W = 1600;
    const TURNAROUND_MAX_W_WIDE = 2400;     // 8-view sheets keep more pixels per figure
    const TURNAROUND_VIEW_MAX_H = 420;
    const TURNAROUND8_VIEW_MAX_H = 340;
    const QUARTER_VIEW_HEAD_TURN = 0.18;    // 3/4 views: gentle turn (0.26 + skew read as a twisted face)

    // Transparent WebP when the browser can encode it, PNG otherwise
    let webpEncodeSupported = null;
    function canvasToCompactDataUrl(canvas, preferWebp = true, quality = 0.86) {
      if (preferWebp && webpEncodeSupported !== false) {
        try {
          const url = canvas.toDataURL('image/webp', quality);
          webpEncodeSupported = url.startsWith('data:image/webp');
          if (webpEncodeSupported) return url;
        } catch (e) { webpEncodeSupported = false; }
      }
      return canvas.toDataURL('image/png');
    }

    // Resize an image data URL to ≤ maxH tall and re-encode compactly (8-view per-slot uploads)
    async function compactViewDataUrl(dataUrl, maxH = TURNAROUND8_VIEW_MAX_H) {
      const img = await loadImageFromUrl(dataUrl);
      const k = Math.min(1, maxH / Math.max(1, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const c = cv.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, 0, 0, cv.width, cv.height);
      return canvasToCompactDataUrl(cv, true);
    }

    // 4-connected components of opaque pixels (alpha > 40) inside columns [x0, x1)
    function labelOpaqueComponents(px, w, h, x0 = 0, x1 = w) {
      const label = new Int32Array(w * h).fill(-1);
      const queue = new Int32Array(w * h);
      const comps = [];
      for (let y = 0; y < h; y++) {
        for (let x = x0; x < x1; x++) {
          const start = y * w + x;
          if (label[start] !== -1 || px[start * 4 + 3] <= 40) continue;
          const cid = comps.length;
          let qh = 0, qt = 0, n = 0, sx = 0, mnX = w, mxX = -1, mnY = h, mxY = -1;
          label[start] = cid;
          queue[qt++] = start;
          while (qh < qt) {
            const i = queue[qh++];
            const cx = i % w, cy = (i - cx) / w;
            n++; sx += cx;
            if (cx < mnX) mnX = cx; if (cx > mxX) mxX = cx;
            if (cy < mnY) mnY = cy; if (cy > mxY) mxY = cy;
            const nb = [cx > x0 ? i - 1 : -1, cx < x1 - 1 ? i + 1 : -1, cy > 0 ? i - w : -1, cy < h - 1 ? i + w : -1];
            for (const j of nb) {
              if (j >= 0 && label[j] === -1 && px[j * 4 + 3] > 40) { label[j] = cid; queue[qt++] = j; }
            }
          }
          comps.push({ id: cid, n, cx: sx / n, minX: mnX, maxX: mxX, minY: mnY, maxY: mxY, h: mxY - mnY + 1 });
        }
      }
      return { label, comps };
    }

    // Crop one component (others transparent), +2 px padding, scaled to ≤ maxH px tall
    // → PNG data URL (4-view, unchanged) or compact WebP (8-view: compact = true)
    function cropComponentToDataUrl(px, w, h, label, comp, maxH = TURNAROUND_VIEW_MAX_H, compact = false) {
      const encode = (cv) => compact ? canvasToCompactDataUrl(cv, true) : cv.toDataURL('image/png');
      const pad = 2;
      const x0 = Math.max(0, comp.minX - pad), y0 = Math.max(0, comp.minY - pad);
      const x1 = Math.min(w - 1, comp.maxX + pad), y1 = Math.min(h - 1, comp.maxY + pad);
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
      const cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      const ctx = cv.getContext('2d');
      const out = ctx.createImageData(cw, ch);
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const si = (y + y0) * w + (x + x0);
          const di = (y * cw + x) * 4;
          // keep the component plus its 1-2 px feathered rim (semi-transparent, unlabelled neighbours)
          const keep = comp.ids.has(label[si]) || (label[si] === -1 && px[si * 4 + 3] > 0);
          if (!keep) continue;
          out.data[di] = px[si * 4]; out.data[di + 1] = px[si * 4 + 1]; out.data[di + 2] = px[si * 4 + 2]; out.data[di + 3] = px[si * 4 + 3];
        }
      }
      ctx.putImageData(out, 0, 0);
      if (ch <= maxH) return encode(cv);
      const k = maxH / ch;
      const sc = document.createElement('canvas');
      sc.width = Math.max(1, Math.round(cw * k)); sc.height = maxH;
      const sctx = sc.getContext('2d');
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(cv, 0, 0, sc.width, sc.height);
      return encode(sc);
    }

    // Parts of one pawn stacked vertically (head / body / pedestal split by a thin gap) → one figure group
    function groupFigureComponents(comps) {
      const groups = [];
      [...comps].sort((a, b) => a.minX - b.minX).forEach(c => {
        const g = groups.find(gr => {
          const ov = Math.min(gr.maxX, c.maxX) - Math.max(gr.minX, c.minX);
          return ov > 0.3 * Math.min(gr.maxX - gr.minX + 1, c.maxX - c.minX + 1);
        });
        if (g) {
          g.ids.add(c.id);
          g.cxSum += c.cx * c.n; g.n += c.n;
          g.minX = Math.min(g.minX, c.minX); g.maxX = Math.max(g.maxX, c.maxX);
          g.minY = Math.min(g.minY, c.minY); g.maxY = Math.max(g.maxY, c.maxY);
        } else {
          groups.push({ ids: new Set([c.id]), cxSum: c.cx * c.n, n: c.n, minX: c.minX, maxX: c.maxX, minY: c.minY, maxY: c.maxY });
        }
      });
      groups.forEach(g => { g.cx = g.cxSum / g.n; g.h = g.maxY - g.minY + 1; });
      return groups.sort((a, b) => a.cx - b.cx);
    }

    // Mean horizontal position of exposed wooden skin in the head band (cx / W), or null
    async function computeHeadSkinCenterRatio(dataUrl) {
      const img = await loadImageFromUrl(dataUrl);
      const W = img.naturalWidth, H = img.naturalHeight;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, W, H).data;
      let n = 0, sx = 0;
      for (let y = Math.floor(0.12 * H); y < Math.ceil(0.46 * H); y++) {
        for (let x = 0; x < W; x++) {
          const o = (y * W + x) * 4;
          const r = px[o], g = px[o + 1], b = px[o + 2], a = px[o + 3];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (a > 120 && lum > 54 && r >= g - 6 && g >= b - 4 && r - b >= 16) { n++; sx += x; }
        }
      }
      return n >= 12 ? (sx / n) / W : null;
    }

    // Head-side texture roughness of one cropped frame (data URL or canvas).
    // Head band y 16–36 %: per row the opaque span minus a 3 px outer ink outline; on its inner left
    // and right 38 % → roughness = mean(|∂x lum| + |∂y lum|) + 45 · share(lum < 90).
    // Smooth, bright wood (the face) scores low; hair strands and shading score high.
    // Returns rightRoughness − leftRoughness: > 0 → the frame looks toward screen LEFT.
    async function measureHeadSideRoughness(src) {
      let cv = src;
      if (typeof src === 'string') {
        const img = await loadImageFromUrl(src);
        cv = document.createElement('canvas');
        cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        cv.getContext('2d').drawImage(img, 0, 0);
      }
      const W = cv.width, H = cv.height;
      if (!W || !H) return 0;
      const px = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
      const lum = (x, y) => { const o = (y * W + x) * 4; return 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]; };
      const opaque = (x, y) => px[(y * W + x) * 4 + 3] > 100;
      const OUTLINE = 3;
      const acc = { L: { g: 0, d: 0, n: 0 }, R: { g: 0, d: 0, n: 0 } };
      const y0 = Math.max(1, Math.floor(0.16 * H)), y1 = Math.min(H - 1, Math.floor(0.36 * H));
      for (let y = y0; y <= y1; y++) {
        let rowMin = -1, rowMax = -1;
        for (let x = 0; x < W; x++) if (opaque(x, y)) { if (rowMin < 0) rowMin = x; rowMax = x; }
        if (rowMin < 0) continue;
        const inMin = rowMin + OUTLINE, inMax = rowMax - OUTLINE;
        const inW = inMax - inMin;
        if (inW < 6) continue;
        const band = 0.38 * inW;
        for (let x = Math.max(1, inMin); x <= inMax; x++) {
          const side = x <= inMin + band ? acc.L : x >= inMax - band ? acc.R : null;
          if (!side || !opaque(x, y)) continue;
          const l = lum(x, y);
          side.g += Math.abs(l - lum(x - 1, y)) + Math.abs(l - lum(x, y - 1));
          if (l < 90) side.d++;
          side.n++;
        }
      }
      const rough = (s) => s.n ? s.g / s.n + (s.d / s.n) * 45 : 0;
      return rough(acc.R) - rough(acc.L);
    }

    // Keep the largest figure inside each of `count` equal columns (labels / neighbours / watermark dropped)
    function splitSheetIntoEqualColumns(px, w, h, count, maxH, compact) {
      const cells = [];
      for (let q = 0; q < count; q++) {
        const x0 = Math.floor((q * w) / count), x1 = Math.floor(((q + 1) * w) / count);
        const sub = labelOpaqueComponents(px, w, h, x0, x1);
        const qMax = sub.comps.reduce((m, c) => Math.max(m, c.n), 0);
        const best = groupFigureComponents(sub.comps.filter(c => c.n >= qMax * 0.15)).sort((a, b) => b.n - a.n)[0];
        if (!best) return null;
        cells.push(cropComponentToDataUrl(px, w, h, sub.label, best, maxH, compact));
      }
      return cells;
    }

    // Unified 1·4·8-view sheet splitter.
    //   → { mode: 1 }  (single figure: caller uses the 1-image pipeline)
    //   → { mode: 4, front, back, left, right, splitByComponents }                 (PNG, ≤ 420 px)
    //   → { mode: 8, views: { front, frontRight, …, frontLeft }, splitByComponents, facesLeftFirst }  (WebP, ≤ 340 px)
    async function processTurnaroundSheetImage(imgEl, forceMode = 'auto') {
      const aspect = imgEl.naturalWidth / Math.max(1, imgEl.naturalHeight);
      // (1) resize (≤ 2400 wide for 8-view-sized sheets, ≤ 1600 otherwise) + background / floor-shadow fill
      const ratio = Math.min(1, (aspect < 2.0 ? TURNAROUND_MAX_W : TURNAROUND_MAX_W_WIDE) / imgEl.naturalWidth);
      const w = Math.max(4, Math.round(imgEl.naturalWidth * ratio));
      const h = Math.max(1, Math.round(imgEl.naturalHeight * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgEl, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      removeOuterBackgroundFromImageData(imgData, w, h);
      const px = imgData.data;

      // (2) components: drop labels / watermark (< 15% of the largest area or < 30% of the tallest)
      const { label, comps } = labelOpaqueComponents(px, w, h);
      const maxN = comps.reduce((m, c) => Math.max(m, c.n), 0);
      const maxH = comps.reduce((m, c) => Math.max(m, c.h), 0);
      const major = comps.filter(c => c.n >= maxN * 0.15 && c.h >= maxH * 0.30);
      const majorIds = new Set(major.map(c => c.id));
      for (let i = 0; i < w * h; i++) {
        if (label[i] !== -1 && !majorIds.has(label[i])) { px[i * 4 + 3] = 0; label[i] = -1; }
      }

      // Vertically stacked parts of one pawn count as one figure
      const figures = groupFigureComponents(major);
      const N = figures.length;

      // Mode decision (forced → 8 / 4; otherwise by figure count and sheet aspect)
      const fm = String(forceMode);
      let mode;
      if (fm === '8') mode = 8;
      else if (fm === '4') mode = 4;
      else if (N >= 7 || (aspect >= 2.12 && N >= 6)) mode = 8;
      else if ((N >= 3 && N <= 6) || (N >= 2 && aspect >= 1.50 && aspect < 2.12)) mode = 4;
      else mode = 1;
      if (mode === 1) return { mode: 1, figureCount: N };

      if (mode === 8) {
        // (2) exactly 8 figures → their own boxes; otherwise 8 equal columns (12.5 %), largest figure each
        const cells8 = N === 8
          ? figures.map(g => cropComponentToDataUrl(px, w, h, label, g, TURNAROUND8_VIEW_MAX_H, true))
          : splitSheetIntoEqualColumns(px, w, h, 8, TURNAROUND8_VIEW_MAX_H, true);
        if (!cells8) return null;
        // (3) rotation order: cells 1 & 2 show their exposed wood on the left half → turning screen-left first
        // Texture vote (not colour: brown / blonde hair is as warm as the wood). Smooth bright wood =
        // the face side, busy hair strands / ink = the back of the head. Cells 1·2 and their mirrors 6·7.
        const [r1, r2, r6, r7] = await Promise.all([1, 2, 6, 7].map(i => measureHeadSideRoughness(cells8[i])));
        const leftFirstVote = r1 + r2 * 1.4 - r6 * 1.4 - r7;
        const facesLeftFirst = leftFirstVote >= -1.5;
        const order = facesLeftFirst
          ? ['front', 'frontLeft', 'left', 'backLeft', 'back', 'backRight', 'right', 'frontRight']
          : ['front', 'frontRight', 'right', 'backRight', 'back', 'backLeft', 'left', 'frontLeft'];
        const views = {};
        order.forEach((k, i) => { views[k] = cells8[i]; });
        return { mode: 8, views, splitByComponents: N === 8, facesLeftFirst, leftFirstVote: Number(leftFirstVote.toFixed(2)) };
      }

      let cells;
      if (N === 4) {
        cells = figures.map(g => cropComponentToDataUrl(px, w, h, label, g));
      } else {
        // Fallback: four equal columns, keep only the largest figure inside each
        cells = splitSheetIntoEqualColumns(px, w, h, 4, TURNAROUND_VIEW_MAX_H, false);
        if (!cells) return null;
      }

      // (3) 0 → front, 1 → back; the two side cells are assigned by where their wooden face sits
      const r2 = await computeHeadSkinCenterRatio(cells[2]);
      const r3 = await computeHeadSkinCenterRatio(cells[3]);
      let rightIdx = 2, leftIdx = 3;
      if (r2 != null && r2 < 0.49) { rightIdx = 3; leftIdx = 2; }
      else if (r2 == null && r3 != null && r3 > 0.51) { rightIdx = 3; leftIdx = 2; }
      return { mode: 4, front: cells[0], back: cells[1], right: cells[rightIdx], left: cells[leftIdx], splitByComponents: N === 4 };
    }

    // Face placement + mask for a front / 3/4 / side view image (back kinds keep only the image)
    async function buildPawnViewData(dataUrl, kind, tolerance = 1.0) {
      if (PAWN_BACK_VIEW_KINDS.includes(kind)) return { dataUrl };
      let place = null;
      try { place = await autoDetectWoodFacePlacement(dataUrl, kind); } catch (e) { place = null; }
      const fx = place ? place.faceX : PAWN_FACE_X_DEFAULT;
      const fy = place ? place.faceY : PAWN_FACE_Y_DEFAULT;
      let mask = null;
      try { mask = await generateWoodFaceMask(dataUrl, fx, fy, tolerance, kind); } catch (e) { mask = null; }
      if (kind === 'left' || kind === 'right') markSideViewUpgraded(null, kind, dataUrl);
      // Side views: headTurn 0 — the profile renderer already draws the turned composition
      const headTurn = place ? place.headTurn : 0;
      return { dataUrl, faceMaskUrl: mask, faceX: fx, faceY: fy, faceScale: place ? place.faceScale : PAWN_FACE_SCALE_DEFAULT, headTurn };
    }

    // Returns true when the image was handled as a sheet (or failed as one), false → use the 1-image pipeline
    async function ingestTurnaroundSheet(who, img, fileName, forced = false) {
      showToast('🎞️ 턴어라운드 시트 분석 중 (배경·글자·워터마크 제거 → 1·4·8면 자동 감지)...');
      let parts = await processTurnaroundSheetImage(img, 'auto');
      if (parts?.mode === 1) {
        if (!forced) return false;
        parts = await processTurnaroundSheetImage(img, 4);   // 🎞️ button: old behaviour, force a 4-way split
      }
      if (!parts) { showToast('⚠️ 시트에서 말을 찾지 못했습니다. 배경이 단색인 4면/8면 시트인지 확인해 주세요.'); return true; }
      if (parts.mode === 8) { await ingestTurnaroundSheet8(who, parts, fileName); return true; }
      const s = stageState;
      const front = await buildPawnViewData(parts.front, 'front');
      const right = await buildPawnViewData(parts.right, 'right');
      const left = await buildPawnViewData(parts.left, 'left');
      const id = 'pawn-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const curName = pawnGet(s, who, 'name');
      const entry = normalizePawnLibraryEntry({
        id,
        name: isDefaultPawnName(curName) ? makeShortPawnNameFromFile(fileName) : curName,
        dataUrl: front.dataUrl,
        rawDataUrl: front.dataUrl,
        faceMaskUrl: front.faceMaskUrl,
        scale: pawnGet(s, who, 'imgScale') ?? 1.0,
        imgFlip: false,
        hairMask: true,
        ...PAWN_RIG_DEFAULTS,
        faceX: front.faceX, faceY: front.faceY, faceScale: front.faceScale, headTurn: front.headTurn,
        faceStyle: pawnGet(s, who, 'faceStyle') || PAWN_RIG_DEFAULTS.faceStyle,
        isTurnaroundSheet: true,
        turnaroundMode: 4,
        views: { front: null, back: { dataUrl: parts.back }, left, right },
        faceSchema: PAWN_FACE_SCHEMA
      });
      syncAllViewFacesToFront(entry);
      globalPawnLibrary[id] = entry;
      savePawnLibraryNow();
      applyPawnLibraryEntryToPawn(who, entry);
      pawnSet(s, who, 'gaze', 'front');     // eyes centred; turn the body with 🧭 몸 방향
      playTriggerSound('click');
      commitStageChanges();
      showToast(`🎞️ [${entry.name}] 4면 시트를 앞·뒤·좌·우로 나눠 저장했습니다${parts.splitByComponents ? '' : ' (4등분 보정 사용)'}. 🧭 몸 방향 버튼이나 , . 키로 돌려 보세요.`);
      return true;
    }

    // 8-view sheet → library entry (front = top-level fields, 7 stored views, no raw copy)
    async function ingestTurnaroundSheet8(who, parts, fileName) {
      const s = stageState;
      const front = await buildPawnViewData(parts.views.front, 'front');
      const views = { front: null };
      for (const k of PAWN_STORED_VIEW_KEYS) {
        views[k] = parts.views[k] ? await buildPawnViewData(parts.views[k], k) : null;
      }
      const id = 'pawn-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const curName = pawnGet(s, who, 'name');
      const entry = normalizePawnLibraryEntry({
        id,
        name: isDefaultPawnName(curName) ? makeShortPawnNameFromFile(fileName) : curName,
        dataUrl: front.dataUrl,
        rawDataUrl: null,
        faceMaskUrl: front.faceMaskUrl,
        scale: pawnGet(s, who, 'imgScale') ?? 1.0,
        imgFlip: false,
        hairMask: true,
        ...PAWN_RIG_DEFAULTS,
        faceX: front.faceX, faceY: front.faceY, faceScale: front.faceScale, headTurn: front.headTurn,
        faceStyle: pawnGet(s, who, 'faceStyle') || PAWN_RIG_DEFAULTS.faceStyle,
        isTurnaroundSheet: true,
        turnaroundMode: 8,
        views,
        faceSchema: PAWN_FACE_SCHEMA
      });
      syncAllViewFacesToFront(entry);
      globalPawnLibrary[id] = entry;
      savePawnLibraryNow();
      applyPawnLibraryEntryToPawn(who, entry);
      pawnSet(s, who, 'gaze', 'front');
      playTriggerSound('click');
      commitStageChanges();
      const fmt = webpEncodeSupported ? 'WebP' : 'PNG';
      showToast(`🎞️ [${entry.name}] 8면 시트를 45° 단위로 나눠 저장했습니다 (${fmt}${parts.splitByComponents ? '' : ' · 8등분 보정 사용'} · ${parts.facesLeftFirst ? '왼쪽' : '오른쪽'} 회전 순서). , . 키로 45°씩 돌려 보세요.`);
    }

    // ---- Automatic wooden backplate for single-image pawns ----
    // Mirrored silhouette (alpha > 40) filled with warm birch gradient + vertical grain + 3 px ink rim
    async function generateAutoWoodBackplate(frontDataUrl) {
      const img = await loadImageFromUrl(frontDataUrl);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) return null;
      const src = document.createElement('canvas');
      src.width = w; src.height = h;
      const sctx = src.getContext('2d', { willReadFrequently: true });
      sctx.translate(w, 0);
      sctx.scale(-1, 1);
      sctx.drawImage(img, 0, 0);
      const a = sctx.getImageData(0, 0, w, h).data;
      const total = w * h;
      const sil = new Uint8Array(total);
      for (let i = 0; i < total; i++) sil[i] = a[i * 4 + 3] > 40 ? 1 : 0;

      // 3 px erosion → wood interior; the eroded ring becomes the ink outline
      const R = 3;
      const offs = [];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) offs.push([dx, dy]);
      const inner = new Uint8Array(total);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!sil[i]) continue;
          let ok = true;
          for (const [dx, dy] of offs) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || !sil[ny * w + nx]) { ok = false; break; }
          }
          inner[i] = ok ? 1 : 0;
        }
      }

      const wood = document.createElement('canvas');
      wood.width = w; wood.height = h;
      const wctx = wood.getContext('2d', { willReadFrequently: true });
      const grad = wctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#d8aa72');
      grad.addColorStop(0.55, '#b67e46');
      grad.addColorStop(1, '#8d5b2d');
      wctx.fillStyle = grad;
      wctx.fillRect(0, 0, w, h);
      // soft side shading for volume
      const side = wctx.createLinearGradient(0, 0, w, 0);
      side.addColorStop(0, 'rgba(60,35,15,0.22)');
      side.addColorStop(0.5, 'rgba(255,235,200,0.08)');
      side.addColorStop(1, 'rgba(60,35,15,0.22)');
      wctx.fillStyle = side;
      wctx.fillRect(0, 0, w, h);
      // vertical wood grain
      for (let gx = 3; gx < w; gx += 5 + ((gx * 7) % 4)) {
        wctx.beginPath();
        const amp = 1 + ((gx * 13) % 3);
        for (let y = 0; y <= h; y += 6) {
          const xx = gx + Math.sin(y / (18 + (gx % 9)) + gx) * amp;
          if (y === 0) wctx.moveTo(xx, y); else wctx.lineTo(xx, y);
        }
        wctx.strokeStyle = (gx % 3 === 0) ? 'rgba(255,232,196,0.13)' : 'rgba(92,56,24,0.20)';
        wctx.lineWidth = (gx % 4 === 0) ? 1.3 : 0.8;
        wctx.stroke();
      }
      const wd = wctx.getImageData(0, 0, w, h).data;

      const out = sctx.createImageData(w, h);
      for (let i = 0; i < total; i++) {
        const o = i * 4;
        if (inner[i]) {
          out.data[o] = wd[o]; out.data[o + 1] = wd[o + 1]; out.data[o + 2] = wd[o + 2]; out.data[o + 3] = 255;
        } else if (sil[i]) {
          out.data[o] = 0x23; out.data[o + 1] = 0x1f; out.data[o + 2] = 0x20; out.data[o + 3] = 255;
        }
      }
      const outCv = document.createElement('canvas');
      outCv.width = w; outCv.height = h;
      outCv.getContext('2d').putImageData(out, 0, 0);
      return outCv.toDataURL('image/png');
    }

    // Lazy, cached: called by the renderer the first time a 1-image pawn is seen from behind
    const autoBackJobs = new Set();
    function ensureAutoWoodBackplate(asset) {
      if (!asset || asset.autoBackDataUrl || asset.views?.back?.dataUrl || autoBackJobs.has(asset.id)) return;
      autoBackJobs.add(asset.id);
      generateAutoWoodBackplate(asset.dataUrl).then(url => {
        const live = globalPawnLibrary[asset.id];
        if (live && url) {
          live.autoBackDataUrl = url;
          savePawnLibrary();
          renderDioramaStage();
          renderPawnViewSlots();
        }
      }).catch(() => {}).finally(() => autoBackJobs.delete(asset.id));
    }

    // ---- Body facing controls ----
    const BODY_FACING_PRESETS = [
      [0, '⬇ 객석', '객석 보기 (0°)'],
      [270, '⬅ 좌측', '좌측 보기 (270°)'],
      [90, '➡ 우측', '우측 보기 (90°)'],
      [180, '⬆ 뒷무대', '뒷무대 보기 · 등돌림 (180°)']
    ];

    function setPawnBodyFacing(who, deg) {
      playTriggerSound('click');
      pawnSet(stageState, who, 'bodyFacing', normalizeBodyFacing(deg));
      commitStageChanges();
    }

    function rotatePawnBodyFacing(who, delta) {
      setPawnBodyFacing(who, (pawnGet(stageState, who, 'bodyFacing') || 0) + delta);
    }

    // , / . keys: rotate the selected pawn ±45°
    function rotateSelectedActorFacing(delta) {
      const selId = editorState.selectedActorId;
      if (isCustomPropId(selId)) {
        const cp = findCustomProp(stageState, selId);
        if (!cp) return;
        const step = Math.sign(delta || 1) * 15;
        cp.yaw = (((cp.yaw || 0) + step) % 360 + 360) % 360;
        if (cp.mode !== 'panel') cp.mode = 'panel';
        commitStageChanges();
        showToast(`🧱 [${cp.name}] 판넬 각도 ${cp.yaw}°`);
        return;
      }
      const who = selectedActorToWho(editorState.selectedActorId);
      if (!who) { showToast('몸 회전은 무대 인물을 선택했을 때만 동작합니다 (Tab 또는 클릭으로 선택).'); return; }
      rotatePawnBodyFacing(who, delta);
      showToast(`🧭 ${pawnDisplayName(who)} 몸 방향 ${normalizeBodyFacing(pawnGet(stageState, who, 'bodyFacing'))}°`);
    }

    function togglePawnShowSideFace(who, checked) {
      pawnSet(stageState, who, 'showSideFace', !!checked);
      commitStageChanges();
    }

    function swapPawnSideViews(who) {
      const asset = getPawnAssetFor(stageState, who);
      if (asset && detectPawnTurnaroundMode(asset) === 8) { swapPawnTurnaroundMirror8(asset); return; }
      if (!asset?.views || (!asset.views.left && !asset.views.right)) { showToast('좌·우 측면 이미지가 등록되어 있지 않습니다.'); return; }
      const { left, right } = asset.views;
      const flipTurn = (v) => v ? { ...v, headTurn: -v.headTurn } : null;
      asset.views.left = flipTurn(right);
      asset.views.right = flipTurn(left);
      savePawnLibraryNow();
      playTriggerSound('click');
      renderDioramaStage();
      renderPawnViewSlots();
      showToast(`↔ [${asset.name}] 좌·우 측면 이미지를 맞바꿨습니다.`);
    }

    // [↔ 좌·우 회전 반전] — 8-view: frontLeft↔frontRight, left↔right, backLeft↔backRight in one go,
    // then the face anchors (faceX / headTurn) of the moved images are re-detected for their new slot
    async function swapPawnTurnaroundMirror8(asset) {
      const v = asset.views;
      [['frontLeft', 'frontRight'], ['left', 'right'], ['backLeft', 'backRight']].forEach(([a, b]) => {
        const tmp = v[a]; v[a] = v[b] || null; v[b] = tmp || null;
      });
      // Immediate, approximate re-sign (mirrored anchor) so the stage never shows a wrong-way head turn
      ['frontLeft', 'frontRight', 'left', 'right'].forEach(k => {
        if (!v[k]) return;
        v[k].faceX = clampPawnFaceX(-v[k].faceX);
        v[k].headTurn = clampPawnRigValue('headTurn', -v[k].headTurn);
      });
      // Saved, thumbnails rebuilt (cache signature dropped: two same-size images would otherwise
      // look "unchanged") and the stage redrawn — immediately, and again after the re-anchoring
      const commitSwap = () => {
        savePawnLibraryNow();
        document.querySelectorAll('[id^="pawn-views-"]').forEach(bar => { bar.dataset.sig = ''; });
        renderPawnViewSlots();
        renderDioramaStage();
      };
      playTriggerSound('click');
      commitSwap();
      showToast(`↔ [${asset.name}] 8면 좌·우 회전 순서를 반전했습니다 (반측면·측면·반후면 3쌍 + 얼굴 좌표 재정렬).`);
      for (const k of ['frontLeft', 'frontRight', 'left', 'right']) {
        if (v[k]) await realignSideView(asset, k);
      }
      commitSwap();
    }

    const PAWN_VIEW_SLOT_NAMES = {
      front: '앞면', frontRight: '우앞 반측면', right: '우측', backRight: '우뒤 반후면',
      back: '뒷면', backLeft: '좌뒤 반후면', left: '좌측', frontLeft: '좌앞 반측면'
    };

    // Replace a single view slot (any of the 8 directions) of the equipped character
    function openPawnViewSlotUpload(who, kind) {
      const asset = getPawnAssetFor(stageState, who);
      if (!asset) { showToast('먼저 📁 외형 업로드나 🎞️ 4·8면 시트 업로드로 캐릭터를 등록해 주세요.'); return; }
      const input = document.getElementById('file-pawn-view-slot');
      if (!input) return;
      input.dataset.who = who;
      input.dataset.kind = kind;
      input.click();
    }

    async function handlePawnViewSlotUpload(e) {
      const input = e.target;
      const file = input.files?.[0];
      input.value = '';
      const who = input.dataset.who, kind = input.dataset.kind;
      const asset = getPawnAssetFor(stageState, who);
      if (!file || !asset || !/^image\//.test(file.type)) return;
      try {
        showToast(`🪄 ${PAWN_VIEW_SLOT_NAMES[kind] || kind} 이미지 처리 중...`);
        const processed = await processPawnImageFile(file);
        // 8-view characters stay compact: ≤ 340 px tall WebP per slot
        const is8 = detectPawnTurnaroundMode(asset) === 8 || PAWN_DIAGONAL_VIEW_KINDS.includes(kind);
        const dataUrl = is8 ? await compactViewDataUrl(processed.dataUrl) : processed.dataUrl;
        if (kind === 'front') {
          const v = await buildPawnViewData(dataUrl, 'front', asset.toleranceFactor);
          Object.assign(asset, { dataUrl, rawDataUrl: is8 ? null : dataUrl, faceMaskUrl: v.faceMaskUrl, faceX: v.faceX, faceY: v.faceY, faceScale: v.faceScale, headTurn: v.headTurn, autoBackDataUrl: null });
          applyPawnLibraryEntryToPawn(who, asset);
          ensureAutoWoodBackplate(asset);
        } else {
          const base = { front: null };
          PAWN_STORED_VIEW_KEYS.forEach(k => { base[k] = null; });
          asset.views = { ...base, ...(asset.views || {}) };
          asset.views[kind] = await buildPawnViewData(dataUrl, kind, asset.toleranceFactor);
        }
        syncAllViewFacesToFront(asset);
        asset.isTurnaroundSheet = !!(asset.views && PAWN_STORED_VIEW_KEYS.some(k => asset.views[k]));
        asset.turnaroundMode = detectPawnTurnaroundMode(asset);
        savePawnLibraryNow();
        playTriggerSound('click');
        commitStageChanges();
        renderPawnViewSlots();
      } catch (err) {
        showToast('이미지를 불러오지 못했습니다.');
      }
    }

    function ensurePawnFacingAndViewControls(who) {
      const dom = pawnDomKey(who);
      const assetBar = document.getElementById(`pawn-asset-bar-${dom}`);
      if (!assetBar) return;

      // 🧭 body facing block — the main direction control, placed above the (now secondary) gaze select
      if (!document.getElementById(`pawn-facing-${dom}`)) {
        const block = document.createElement('div');
        block.id = `pawn-facing-${dom}`;
        block.className = 'space-y-1 p-2 rounded-xl bg-amber-50 border-2 border-amber-400';
        block.innerHTML = `
          <div class="flex justify-between items-center text-[10.5px] font-bold text-stone-700">
            <span>🧭 몸 방향</span>
            <span class="flex items-center gap-1">
              <button onclick="rotatePawnBodyFacing('${who}', -45)" class="paper-btn px-1.5 py-0 rounded-md text-[10px] font-extrabold" title="반시계 45° 회전 [,]">↺ -45°</button>
              <span id="val-facing-${dom}" class="font-mono-tech text-amber-800 w-9 text-center">0°</span>
              <button onclick="rotatePawnBodyFacing('${who}', 45)" class="paper-btn px-1.5 py-0 rounded-md text-[10px] font-extrabold" title="시계 45° 회전 [.]">↻ +45°</button>
            </span>
          </div>
          <div class="grid grid-cols-4 gap-1">
            ${BODY_FACING_PRESETS.map(([deg, lbl, title]) => `<button id="btn-facing-${dom}-${deg}" onclick="setPawnBodyFacing('${who}', ${deg})" title="${title}" class="paper-btn py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap">${lbl}</button>`).join('')}
          </div>
        `;
        const gazeSel = document.getElementById(isMainPawnWho(who) ? `select-gaze-${dom}` : `xp-gaze-${dom}`);
        const gazeGrid = gazeSel?.parentElement?.parentElement;
        if (gazeGrid && gazeGrid.contains(gazeSel) && gazeGrid !== assetBar.parentElement) gazeGrid.before(block);
        else assetBar.parentElement.before(block);
      }

      // 🎞️ sheet upload next to 📁 외형 업로드
      if (!document.getElementById(`btn-sheet-upload-${dom}`)) {
        const fileInput = document.getElementById(`file-pawn-asset-${dom}`);
        const uploadBtn = fileInput?.previousElementSibling?.firstElementChild;
        if (uploadBtn) {
          const btn = document.createElement('button');
          btn.id = `btn-sheet-upload-${dom}`;
          btn.className = 'paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-sky-100';
          btn.title = '4면(앞·뒤·좌·우) 또는 8면(45° 간격) 턴어라운드 시트를 자동 감지해 분할합니다 (일반 📁 외형 업로드에 올려도 자동 감지)';
          btn.textContent = '🎞️ 4·8면 시트 업로드';
          btn.onclick = () => document.getElementById(`file-pawn-sheet-${dom}`)?.click();
          uploadBtn.after(btn);
          const sheetInput = document.createElement('input');
          sheetInput.id = `file-pawn-sheet-${dom}`;
          sheetInput.type = 'file';
          sheetInput.accept = 'image/*';
          sheetInput.className = 'hidden';
          sheetInput.onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; ingestPawnImageFile(who, f, true); };
          fileInput.after(sheetInput);
        }
      }

      // [앞][뒤][좌][우] slot bar + ↔ swap + 측면 표정
      if (!document.getElementById(`pawn-views-${dom}`)) {
        const bar = document.createElement('div');
        bar.id = `pawn-views-${dom}`;
        bar.className = 'flex items-center gap-1 flex-wrap';
        assetBar.after(bar);
      }
      if (!document.getElementById('file-pawn-view-slot')) {
        const slotInput = document.createElement('input');
        slotInput.id = 'file-pawn-view-slot';
        slotInput.type = 'file';
        slotInput.accept = 'image/*';
        slotInput.className = 'hidden';
        slotInput.onchange = handlePawnViewSlotUpload;
        document.body.appendChild(slotInput);
      }
    }

    function renderPawnViewSlots() {
      getAllPawnWhos().forEach(who => {
        const dom = pawnDomKey(who);
        const bar = document.getElementById(`pawn-views-${dom}`);
        if (!bar) return;
        const asset = getPawnAssetFor(stageState, who);
        const facing = normalizeBodyFacing(pawnGet(stageState, who, 'bodyFacing'));
        const curView = selectPawnBodyView(asset, facing);
        const showSide = pawnGet(stageState, who, 'showSideFace') !== false;
        const editKind = getEditableSideView(who)?.kind || 'front';
        const mode8 = !!asset && detectPawnTurnaroundMode(asset) === 8;
        const sig = [asset?.id || '', asset?.dataUrl?.length || 0, asset?.autoBackDataUrl?.length || 0,
          PAWN_STORED_VIEW_KEYS.map(k => asset?.views?.[k]?.dataUrl?.length || 0).join('/'), curView, showSide, editKind, mode8].join('|');
        if (bar.dataset.sig === sig) return;
        bar.dataset.sig = sig;
        if (!asset) {
          bar.innerHTML = `<span class="text-[9.5px] text-stone-500 font-bold">기본 나무말 · 외형을 올리면 🧭 앞/뒤/좌/우 4면 슬롯이 열립니다</span>`;
          return;
        }
        const slot = (kind, label) => {
          const url = kind === 'front' ? asset.dataUrl : kind === 'back' ? (asset.views?.back?.dataUrl || asset.autoBackDataUrl) : asset.views?.[kind]?.dataUrl;
          const auto = kind === 'back' && !asset.views?.back?.dataUrl && !!asset.autoBackDataUrl;
          const active = curView === kind;
          // [앞]/[좌]/[우] with an image: click = choose which face to fine-tune; ⤒ = replace the image
          // (face fine-tuning is available on front / left / right; 3/4 and back-diagonal cells upload directly)
          const editable = ['front', 'left', 'right'].includes(kind) && !!url && (kind === 'front' || !!asset.views?.[kind]);
          const editing = editable && editKind === kind;
          const mainClick = editable ? `setPawnEditView('${who}','${kind}')` : `openPawnViewSlotUpload('${who}','${kind}')`;
          const title = editable
            ? `${label}면 표정 위치 조정 대상으로 선택 (⤒ = 이미지 교체)`
            : `${label} 이미지 ${url ? '교체' : '추가'} 업로드${auto ? ' (현재: 자동 원목 뒷판)' : ''}`;
          return `
            <span class="relative shrink-0 inline-block">
              <button onclick="${mainClick}" title="${title}"
                class="relative block ${mode8 ? 'w-11' : 'w-8'} h-10 rounded-md border-2 ${editing ? 'border-sky-600 ring-2 ring-sky-300' : active ? 'border-amber-500 ring-2 ring-amber-300' : 'border-stone-800'} bg-[#f7f3e8] overflow-hidden">
                ${url ? `<img src="${url}" class="w-full h-full object-contain pointer-events-none" draggable="false" />` : `<span class="text-stone-400 font-black text-sm">+</span>`}
                <span class="absolute bottom-0 inset-x-0 text-[8px] font-black leading-tight whitespace-nowrap overflow-hidden ${editing ? 'bg-sky-200' : auto ? 'bg-amber-200' : 'bg-white/90'} text-stone-900">${label}${auto ? '·자동' : editing ? '·✎' : ''}</span>
              </button>
              ${editable ? `<button onclick="openPawnViewSlotUpload('${who}','${kind}')" title="${label} 이미지 교체 업로드" class="absolute -top-1 -right-1 w-3.5 h-3.5 leading-none rounded-full bg-white border border-stone-800 text-[8px] font-black text-stone-800">⤒</button>` : ''}
            </span>`;
        };
        // 8-view character: compact 4 × 2 thumbnail grid (row 1: 0°–135°, row 2: 180°–315°)
        const grid8 = mode8 ? `
          <div class="grid grid-cols-4 gap-1 shrink-0" title="8면 턴어라운드 · 각 칸의 말이 화살표 쪽을 보고 있으면 정상 (반대면 ↔ 좌·우 회전 반전) · 칸 클릭 = 표정 조정 대상 선택 또는 이미지 교체">
            ${[['front', '앞 0°'], ['frontRight', '우앞 ↘'], ['right', '우 ➡'], ['backRight', '우뒤 ↗'],
               ['back', '뒤 180°'], ['backLeft', '좌뒤 ↖'], ['left', '좌 ⬅'], ['frontLeft', '좌앞 ↙']]
              .map(([k, l]) => slot(k, l)).join('')}
          </div>` : '';
        bar.innerHTML = `
          ${mode8 ? grid8 : `${slot('front', '앞')}${slot('back', '뒤')}${slot('left', '좌')}${slot('right', '우')}`}
          <button onclick="swapPawnSideViews('${who}')" class="paper-btn px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold" title="${mode8 ? '반측면·측면·반후면 좌우 3쌍을 한 번에 맞바꾸고 얼굴 좌표를 재정렬합니다' : '좌·우 측면 이미지를 서로 바꿉니다'}">${mode8 ? '↔ 좌·우 회전 반전' : '↔ 좌·우'}</button>
          <label class="flex items-center gap-1 text-[10px] font-bold text-stone-700 cursor-pointer" title="좌/우 측면 뷰에서도 표정을 합성합니다">
            <input type="checkbox" ${showSide ? 'checked' : ''} onchange="togglePawnShowSideFace('${who}', this.checked)" class="accent-amber-600" />측면 표정
          </label>
        `;
        // Older 1-image characters get their wooden backplate generated once, in the background
        if (!asset.views?.back && !asset.autoBackDataUrl) ensureAutoWoodBackplate(asset);
        // Older sheets: side views re-anchored with the front-rim rule + safe silhouette mask (once)
        ensureSideViewsUpgraded(asset);
      });
    }

    // 👁️ Manual fixed gaze: the eyes never follow the camera — only these buttons move them.
    // (The body turn is 🧭 몸 방향.) Same five options for A · B and every extra pawn.
    const MANUAL_GAZE_OPTIONS = [['front', '정면'], ['left', '좌측'], ['right', '우측'], ['up', '위'], ['down', '아래']];
    const MANUAL_GAZE_LABEL = '👁️ 눈 시선 (수동 고정)';

    function syncGazeGlanceLabels(who) {
      const dom = pawnDomKey(who);
      const main = isMainPawnWho(who);
      const sel = document.getElementById(main ? `select-gaze-${dom}` : `xp-gaze-${dom}`);
      if (!sel) return;
      sel.parentElement?.classList.remove('opacity-60');
      const label = sel.previousElementSibling;
      if (label && label.textContent !== MANUAL_GAZE_LABEL) {
        label.textContent = MANUAL_GAZE_LABEL;
        label.title = '카메라를 어느 쪽으로 돌려도 눈은 따라오지 않습니다. 여기서 고른 방향으로만 고정됩니다 (몸은 🧭 몸 방향).';
      }
      const allowed = MANUAL_GAZE_OPTIONS;
      const cur = pawnGet(stageState, who, 'gaze') || 'front';
      // Rebuild once: [정면][좌측][우측][위][아래]; an old '등 돌리기' value stays selectable only while in use
      const legacyBack = cur === 'back';
      const sig = allowed.map(o => o[0]).join(',') + (legacyBack ? ',back' : '');
      if (sel.dataset.gazeSig !== sig) {
        sel.dataset.gazeSig = sig;
        sel.innerHTML = allowed.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')
          + (legacyBack ? '<option value="back">(구버전) 등 돌리기 · 표정 숨김</option>' : '');
      }
      const valid = allowed.some(o => o[0] === cur) || legacyBack;
      sel.value = valid ? cur : 'front';
    }

    function syncPawnFacingControls() {
      getAllPawnWhos().forEach(who => {
        ensurePawnFacingAndViewControls(who);
        syncGazeGlanceLabels(who);
        const dom = pawnDomKey(who);
        const f = normalizeBodyFacing(pawnGet(stageState, who, 'bodyFacing'));
        const lbl = document.getElementById(`val-facing-${dom}`);
        if (lbl) lbl.textContent = `${f}°`;
        BODY_FACING_PRESETS.forEach(([deg]) => document.getElementById(`btn-facing-${dom}-${deg}`)?.classList.toggle('bg-amber-300', f === deg));
      });
      renderPawnViewSlots();
    }

    // Copy the pawn's current preset values back into its library entry (debounced save)
    function syncLibraryPresetFromPawn(who, fields) {
      const entry = getPawnAssetFor(stageState, who);
      if (!entry) return;
      const s = stageState;
      if (fields.includes('name')) entry.name = String(pawnGet(s, who, 'name') || entry.name).slice(0, 24);
      if (fields.includes('faceX')) entry.faceX = clampPawnFaceX(pawnGet(s, who, 'faceX'));
      if (fields.includes('faceY')) entry.faceY = clampPawnFaceY(pawnGet(s, who, 'faceY'));
      if (fields.includes('faceScale')) entry.faceScale = clampPawnFaceScale(pawnGet(s, who, 'faceScale'));
      if (fields.includes('scale')) entry.scale = clampPawnScale(pawnGet(s, who, 'imgScale'));
      if (fields.includes('imgFlip')) entry.imgFlip = !!pawnGet(s, who, 'imgFlip');
      if (fields.includes('hairMask')) entry.hairMask = pawnGet(s, who, 'hairMask') !== false;
      PAWN_RIG_KEYS.forEach(k => { if (fields.includes(k) || fields.includes('rig')) entry[k] = clampPawnRigValue(k, pawnGet(s, who, k)); });
      entry.faceSchema = PAWN_FACE_SCHEMA;
      savePawnLibrary();
    }

    function handlePawnAssetUpload(who, e) {
      const file = e.target.files?.[0];
      e.target.value = '';
      ingestPawnImageFile(who, file);
    }

    function handlePawnCardDragOver(e) {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }
    }

    function handlePawnCardDrop(who, e) {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      e.preventDefault();
      e.stopPropagation();
      ingestPawnImageFile(who, file);
    }

    // Thumbnail click: image + saved role name + face X/Y/size + scale in one go
    function selectPawnAsset(who, assetId) {
      const entry = globalPawnLibrary[assetId];
      if (!entry) return;
      playTriggerSound('click');
      applyPawnLibraryEntryToPawn(who, entry);
      commitStageChanges();
    }

    function deletePawnAsset(assetId) {
      if (!globalPawnLibrary[assetId]) return;
      const nm = globalPawnLibrary[assetId].name;
      if (!confirm(`캐릭터 보관함에서 [${nm}] 외형을 삭제할까요?\n이 외형을 쓰는 모든 장표의 말은 기본 나무말로 돌아갑니다.`)) return;
      delete globalPawnLibrary[assetId];
      savePawnLibraryNow();
      const clearIn = (st) => {
        if (!st) return;
        PAWN_KEYS.forEach(k => { if (st[`${k}AssetId`] === assetId) st[`${k}AssetId`] = null; });
        (st.extraPawns || []).forEach(p => { if (p.assetId === assetId) p.assetId = null; });
      };
      slides.forEach(sl => clearIn(sl.state));
      clearIn(stageState);
      commitStageChanges();
      showToast(`🗑️ [${nm}] 외형을 보관함에서 삭제했습니다.`);
    }

    function clearPawnAsset(who) {
      playTriggerSound('click');
      pawnSet(stageState, who, 'assetId', null);
      commitStageChanges();
      showToast(`✕ ${pawnDisplayName(who)} → 기본 벡터 나무말로 복귀`);
    }

    function togglePawnImgFlip(who) {
      playTriggerSound('click');
      pawnSet(stageState, who, 'imgFlip', !pawnGet(stageState, who, 'imgFlip'));
      syncLibraryPresetFromPawn(who, ['imgFlip']);
      commitStageChanges();
    }

    function updatePawnAssetFromUI(who) {
      const dom = pawnDomKey(who);
      const s = stageState;
      const nameEl = document.getElementById(`input-pawn-name-${dom}`);
      const bgEl = document.getElementById(`chk-pawn-bgremove-${dom}`);
      const ovEl = document.getElementById(`chk-pawn-overlay-${dom}`);
      const scEl = document.getElementById(`slider-pawn-scale-${dom}`);
      const fallbackName = isMainPawnWho(who) ? PAWN_DEFAULT_NAMES[dom] : (pawnGet(s, who, 'name') || '인물');
      if (nameEl) pawnSet(s, who, 'name', nameEl.value.trim().slice(0, 16) || fallbackName);
      if (bgEl) pawnSet(s, who, 'bgRemove', bgEl.checked);
      if (ovEl) pawnSet(s, who, 'overlayFace', ovEl.checked);
      const hmEl = document.getElementById(`chk-pawn-hairmask-${dom}`);
      if (hmEl) pawnSet(s, who, 'hairMask', hmEl.checked);
      if (scEl) pawnSet(s, who, 'imgScale', clampPawnScale((parseInt(scEl.value, 10) || 100) / 100));
      const fields = [];
      if (nameEl) fields.push('name');
      if (scEl) fields.push('scale');
      if (hmEl) fields.push('hairMask');
      if (fields.length) syncLibraryPresetFromPawn(who, fields);
      commitStageChanges();
    }

    const PAWN_LOOK_FIELDS = ['assetId', 'name', 'imgScale', 'faceX', 'faceY', 'faceScale', 'hairMask', 'imgFlip', 'bgRemove', 'overlayFace', ...PAWN_RIG_KEYS];

    function applyPawnLookToAllSlides(who) {
      const s = stageState;
      if (!isMainPawnWho(who) && !findExtraPawn(s, who)) return;
      let applied = 0;
      slides.forEach(sl => {
        if (!sl.state) return;
        if (isMainPawnWho(who)) {
          PAWN_LOOK_FIELDS.forEach(f => pawnSet(sl.state, who, f, pawnGet(s, who, f)));
          sl.state.pawnFaceSchema = PAWN_FACE_SCHEMA;
          applied++;
        } else if (findExtraPawn(sl.state, who)) {
          PAWN_LOOK_FIELDS.forEach(f => pawnSet(sl.state, who, f, pawnGet(s, who, f)));
          applied++;
        }
      });
      playTriggerSound('click');
      syncCurrentSlideState();
      const nm = pawnDisplayName(who);
      showToast(isMainPawnWho(who)
        ? `📑 ${nm}의 외형·배역명·크기·표정 리깅을 전체 ${applied}장에 적용했습니다.`
        : `📑 ${nm}이(가) 등장하는 ${applied}장에 외형·표정 리깅을 적용했습니다.`);
    }

    // ---- Face position aimer (click-to-align mini preview + X / Y / size) ----
    // Rig sliders: [key, label, min, max, step, display]  (values in UI = value × 100 for % keys)
    const FACE_RIG_SLIDERS_MAIN = [
      ['mouthFollow', '입 따라감', 0, 100, 5, 'pct'],
      ['sphereWrap', '구면 곡률', 0, 80, 5, 'pct']
    ];
    const FACE_RIG_SLIDERS_DETAIL = [
      ['eyeSpread', '눈 간격', 60, 140, 2, 'pct'],
      ['mouthGap', '입 높이', 60, 150, 2, 'pct'],
      ['headTurn', '고개 회전', -30, 30, 1, 'pct'],
      ['strokeWeight', '선 굵기', 12, 50, 1, 'px'],
      ['carveRim', '음각 림', 0, 100, 5, 'pct'],
      ['woodInkBlend', '잉크 농도', 30, 100, 2, 'pct']
    ];

    function faceRigSliderHTML(who, dom, [key, label, min, max, step]) {
      return `
        <div>
          <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>${label}</span><span id="val-rig-${key}-${dom}" class="font-mono-tech text-amber-800">-</span></div>
          <input id="rig-${key}-${dom}" type="range" min="${min}" max="${max}" step="${step}" value="${min}" oninput="onFaceRigSlider('${who}','${key}')" onchange="onFaceRigSlider('${who}','${key}', true)" />
        </div>`;
    }

    function buildFaceAimerHTML(who, dom) {
      return `
        <div class="p-2 rounded-xl bg-[#f7f3e8] border-2 border-stone-800 space-y-1.5">
          <div class="flex gap-2 items-start">
            <div class="shrink-0 text-center">
              <svg id="face-aim-svg-${dom}" width="96" height="114" viewBox="-62 -140 124 148" class="block rounded-lg border-2 border-stone-800 bg-white cursor-crosshair" onclick="onFaceAimClick('${who}', event)"></svg>
              <div class="text-[9.5px] text-stone-600 font-bold mt-0.5 leading-tight">👆 원목 머리 클릭</div>
            </div>
            <div class="flex-1 min-w-0 space-y-1">
              <div id="face-aim-title-${dom}" class="text-[10.5px] font-black text-stone-800">🎯 얼굴 위치 조준</div>
              <div>
                <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>가로(X)</span><span id="val-face-x-${dom}" class="font-mono-tech text-amber-800">0</span></div>
                <input id="face-x-${dom}" type="range" min="${PAWN_FACE_X_MIN}" max="${PAWN_FACE_X_MAX}" step="1" value="0" oninput="onFaceAimSlider('${who}')" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>세로(Y)</span><span id="val-face-y-${dom}" class="font-mono-tech text-amber-800">${PAWN_FACE_Y_DEFAULT}</span></div>
                <input id="face-y-${dom}" type="range" min="${PAWN_FACE_Y_MIN}" max="${PAWN_FACE_Y_MAX}" step="1" value="${PAWN_FACE_Y_DEFAULT}" oninput="onFaceAimSlider('${who}')" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>표정크기</span><span id="val-face-s-${dom}" class="font-mono-tech text-amber-800">100%</span></div>
                <input id="face-s-${dom}" type="range" min="${Math.round(PAWN_FACE_SCALE_MIN * 100)}" max="${Math.round(PAWN_FACE_SCALE_MAX * 100)}" step="5" value="100" oninput="onFaceAimSlider('${who}')" />
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button onclick="autoAlignPawnFace('${who}')" class="paper-btn py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-100" title="노출된 원목 얼굴의 무게중심·크기를 다시 감지해 표정을 정중앙에 맞추고 마스크를 재추출합니다">🎯 얼굴 자동정렬</button>
                <button onclick="resetFaceAim('${who}')" class="paper-btn py-0.5 rounded-lg text-[10px] font-extrabold" title="정면 대칭 기본값(X ${PAWN_FACE_X_DEFAULT} · Y ${PAWN_FACE_Y_DEFAULT} · ${Math.round(PAWN_FACE_SCALE_DEFAULT * 100)}%)으로 되돌립니다">↺ 기본값</button>
              </div>
            </div>
          </div>
          <div class="pt-1.5 border-t-2 border-dashed border-stone-300 space-y-1">
            <div>
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>🪵 원목 얼굴 인식 감도</span><span id="val-rig-toleranceFactor-${dom}" class="font-mono-tech text-amber-800">1.00</span></div>
              <div class="flex items-center gap-1.5">
                <input id="rig-toleranceFactor-${dom}" type="range" min="60" max="160" step="2" value="100" class="flex-1" oninput="onFaceRigSlider('${who}','toleranceFactor')" onchange="onFaceRigSlider('${who}','toleranceFactor', true)" />
                <button onclick="forceFaceMaskRefresh('${who}')" class="paper-btn shrink-0 px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold" title="현재 조준점·감도로 머리칼 가림 마스크를 다시 만듭니다">🔄 마스크 재추출</button>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-1">
              <button id="btn-face-style-monoline-${dom}" onclick="setPawnFaceStyle('${who}','monoline')" class="paper-btn py-0.5 rounded-lg text-[10px] font-extrabold">✒️ 강약 연극 모노라인</button>
              <button id="btn-face-style-woodcut-${dom}" onclick="setPawnFaceStyle('${who}','woodcut')" class="paper-btn py-0.5 rounded-lg text-[10px] font-extrabold">🪵 볼드 목각/툰</button>
            </div>
            <div class="grid grid-cols-2 gap-x-2 gap-y-1">
              ${FACE_RIG_SLIDERS_MAIN.map(d => faceRigSliderHTML(who, dom, d)).join('')}
            </div>
            <details class="rounded-lg">
              <summary class="cursor-pointer text-[10px] font-black text-stone-700 select-none">🛠️ 얼굴 선 다듬기 (눈 간격·입 높이·고개·선 굵기)</summary>
              <div class="grid grid-cols-2 gap-x-2 gap-y-1 pt-1">
                ${FACE_RIG_SLIDERS_DETAIL.map(d => faceRigSliderHTML(who, dom, d)).join('')}
              </div>
            </details>
          </div>
        </div>
      `;
    }

    function faceRigToSlider(key, v) {
      return key === 'strokeWeight' ? Math.round(v * 10) : Math.round(v * 100);
    }

    function faceRigFromSlider(key, raw) {
      const n = parseFloat(raw);
      return key === 'strokeWeight' ? n / 10 : n / 100;
    }

    function formatFaceRigValue(key, v) {
      if (key === 'toleranceFactor') return v.toFixed(2);
      if (key === 'strokeWeight') return `${v.toFixed(1)}px`;
      return `${Math.round(v * 100)}%`;
    }

    function onFaceRigSlider(who, key, isFinal = false) {
      const dom = pawnDomKey(who);
      const el = document.getElementById(`rig-${key}-${dom}`);
      if (!el) return;
      const v = clampPawnRigValue(key, faceRigFromSlider(key, el.value));
      pawnSet(stageState, who, key, v);
      const lbl = document.getElementById(`val-rig-${key}-${dom}`);
      if (lbl) lbl.textContent = formatFaceRigValue(key, v);
      syncLibraryPresetFromPawn(who, [key]);
      if (key === 'toleranceFactor') {
        const entry = getPawnAssetFor(stageState, who);
        if (entry) scheduleFaceMaskRefresh(entry, pawnGet(stageState, who, 'faceX'), pawnGet(stageState, who, 'faceY'), isFinal ? 0 : 180, v);
      }
      if (isFinal) commitStageChanges();
      else { renderDioramaStage(); updateFaceAimer(who); }
    }

    function setPawnFaceStyle(who, style) {
      playTriggerSound('click');
      pawnSet(stageState, who, 'faceStyle', clampPawnRigValue('faceStyle', style));
      stageState.flatPawnMode = false;
      syncLibraryPresetFromPawn(who, ['faceStyle']);
      commitStageChanges();
    }

    function ensureFaceAimer(who) {
      const dom = pawnDomKey(who);
      const host = document.getElementById(`pawn-face-aim-${dom}`);
      if (!host) return null;
      if (!host.querySelector(`#face-aim-svg-${CSS.escape(dom)}`)) host.innerHTML = buildFaceAimerHTML(who, dom);
      return host;
    }

    function updateFaceAimer(who) {
      const host = ensureFaceAimer(who);
      if (!host) return;
      const s = stageState;
      const dom = pawnDomKey(who);
      const asset = getPawnAssetFor(s, who);
      const overlayOn = pawnGet(s, who, 'overlayFace') !== false;
      host.classList.toggle('hidden', !asset || !overlayOn);
      if (!asset || !overlayOn) return;

      // Edit target: front (pawn's own values) or a side view of the sheet (values stored in views[kind])
      const side = getEditableSideView(who);
      const fx = clampPawnFaceX(side ? side.view.faceX : (pawnGet(s, who, 'faceX') ?? PAWN_FACE_X_DEFAULT));
      const fy = clampPawnFaceY(side ? side.view.faceY : (pawnGet(s, who, 'faceY') ?? PAWN_FACE_Y_DEFAULT));
      const fs = clampPawnFaceScale(side ? side.view.faceScale : (pawnGet(s, who, 'faceScale') ?? PAWN_FACE_SCALE_DEFAULT));
      const flip = side ? false : !!pawnGet(s, who, 'imgFlip');     // side views are edited in image coordinates
      const href = side ? side.view.dataUrl : (pawnGet(s, who, 'bgRemove') !== false ? asset.dataUrl : (asset.rawDataUrl || asset.dataUrl));
      const aimMaskUrl = side ? side.view.faceMaskUrl : asset.faceMaskUrl;
      const titleEl = document.getElementById(`face-aim-title-${dom}`);
      if (titleEl) titleEl.textContent = `🎯 얼굴 위치 조준 · ${side ? (side.kind === 'right' ? '우측면' : '좌측면') : '앞면'}`;
      const isFlat = s.flatPawnMode !== false;
      const emo = normalizeEmotionKey(pawnGet(s, who, 'emo') || 'neutral');

      const setVal = (id, v) => { const el = document.getElementById(id); if (el && String(el.value) !== String(v)) el.value = v; };
      const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
      setVal(`face-x-${dom}`, fx);
      setVal(`face-y-${dom}`, fy);
      setVal(`face-s-${dom}`, Math.round(fs * 100));
      setTxt(`val-face-x-${dom}`, `${fx}`);
      setTxt(`val-face-y-${dom}`, `${fy}`);
      setTxt(`val-face-s-${dom}`, `${Math.round(fs * 100)}%`);

      const rig = getPawnRig(s, who);
      [...FACE_RIG_SLIDERS_MAIN, ...FACE_RIG_SLIDERS_DETAIL, ['toleranceFactor']].forEach(([key]) => {
        const el = document.getElementById(`rig-${key}-${dom}`);
        if (el && document.activeElement !== el) setVal(`rig-${key}-${dom}`, faceRigToSlider(key, rig[key]));
        setTxt(`val-rig-${key}-${dom}`, formatFaceRigValue(key, rig[key]));
      });
      PAWN_FACE_STYLES.forEach(st => document.getElementById(`btn-face-style-${st}-${dom}`)?.classList.toggle('active', rig.faceStyle === st));

      // Older library entries without a face mask get one generated in the background
      if (asset.faceMaskUrl == null) scheduleFaceMaskRefresh(asset, asset.faceX, asset.faceY, 0, asset.toleranceFactor);

      const svg = document.getElementById(`face-aim-svg-${dom}`);
      if (!svg) return;
      const hairOn = pawnGet(s, who, 'hairMask') !== false;
      const useMask = hairOn && !!aimMaskUrl && (side || pawnGet(s, who, 'bgRemove') !== false);
      const flipAttr = flip ? 'transform="scale(-1, 1)"' : '';
      const maskId = `face-aim-mask-${dom}`;
      const IMG_BOX = 'x="-62" y="-140" width="124" height="148" preserveAspectRatio="xMidYMax meet"';
      const sig = [asset.id, side?.kind || 'front', href.length, flip, fx, fy, fs, isFlat, emo, useMask, (aimMaskUrl || '').length, JSON.stringify(rig)].join('|');
      if (svg.dataset.sig === sig) return;
      svg.dataset.sig = sig;
      // Preview with the same engine as the stage: head-fixed front face or the true profile
      const modeOpts = side
        ? { faceMode: 'profile', profileDir: side.kind === 'right' ? 1 : -1, profileDelta: 0, profileOffsetX: 0 }
        : { faceMode: 'fixed', alphaDeg: 0 };
      svg.innerHTML = `
        ${useMask ? `
          <defs>
            <mask id="${maskId}" maskUnits="userSpaceOnUse" x="-160" y="-220" width="320" height="260">
              <rect x="-160" y="-220" width="320" height="260" fill="#000" />
              <g ${flipAttr}><image href="${aimMaskUrl}" ${IMG_BOX} /></g>
            </mask>
          </defs>` : ''}
        <g ${flipAttr}><image href="${href}" ${IMG_BOX} /></g>
        <line x1="${fx}" y1="-140" x2="${fx}" y2="8" stroke="#f43f5e" stroke-width="0.8" stroke-dasharray="3 2" opacity="0.55" pointer-events="none" />
        <line x1="-62" y1="${fy}" x2="62" y2="${fy}" stroke="#f43f5e" stroke-width="0.8" stroke-dasharray="3 2" opacity="0.55" pointer-events="none" />
        ${buildPawnFaceRigSVG({
          emotion: emo, gaze: 'front', isFlatMode: isFlat, rig, layered: true, ...modeOpts,
          maskAttr: useMask ? `mask="url(#${maskId})"` : '',
          innerTransform: `translate(${fx}, ${fy}) scale(${fs.toFixed(3)})`
        })}
      `;
    }

    // ---- Per-view face editing ([앞] / [좌] / [우] slots pick the target) ----
    const pawnEditViewByDom = {};

    function getEditableSideView(who) {
      const kind = pawnEditViewByDom[pawnDomKey(who)];
      const asset = getPawnAssetFor(stageState, who);
      if ((kind === 'left' || kind === 'right') && asset?.views?.[kind]) return { asset, kind, view: asset.views[kind] };
      return null;
    }

    function setPawnEditView(who, kind) {
      pawnEditViewByDom[pawnDomKey(who)] = kind;
      playTriggerSound('click');
      renderPawnViewSlots();
      updateFaceAimer(who);
      showToast(kind === 'front'
        ? '🎯 앞면 표정 위치를 조정합니다.'
        : `🎯 ${kind === 'right' ? '우측면' : '좌측면'} 옆모습 표정 위치를 조정합니다 (가로·세로·크기·자동정렬).`);
    }

    const sideViewMaskTimers = {};
    function commitSideViewFaceAim(side, fx, fy, fs) {
      const v = side.view;
      v.faceX = clampPawnFaceX(fx);
      v.faceY = clampPawnFaceY(fy);
      v.faceScale = clampPawnFaceScale(fs);
      savePawnLibrary();
      renderDioramaStage();
      getAllPawnWhos().forEach(w => { if (pawnGet(stageState, w, 'assetId') === side.asset.id) updateFaceAimer(w); });
      // Re-extract this view's hair mask from the new anchor (debounced for slider drags)
      const key = `${side.asset.id}:${side.kind}`;
      clearTimeout(sideViewMaskTimers[key]);
      sideViewMaskTimers[key] = setTimeout(async () => {
        let url = null;
        try { url = await generateWoodFaceMask(v.dataUrl, v.faceX, v.faceY, side.asset.toleranceFactor, side.kind); } catch (e) { url = null; }
        if (url) { v.faceMaskUrl = url; markSideViewUpgraded(side.asset.id, side.kind, v.dataUrl); savePawnLibrary(); renderDioramaStage(); getAllPawnWhos().forEach(w => updateFaceAimer(w)); }
      }, 160);
    }

    function commitFaceAim(who, fx, fy, fs, forceFront = false) {
      const s = stageState;
      const side = forceFront ? null : getEditableSideView(who);
      if (side) { commitSideViewFaceAim(side, fx, fy, fs); return; }
      pawnSet(s, who, 'faceX', clampPawnFaceX(fx));
      pawnSet(s, who, 'faceY', clampPawnFaceY(fy));
      pawnSet(s, who, 'faceScale', clampPawnFaceScale(fs));
      syncLibraryPresetFromPawn(who, ['faceX', 'faceY', 'faceScale']);
      commitStageChanges();
      // Re-detect the wooden face area from the new aim point (debounced for slider drags)
      const entry = getPawnAssetFor(s, who);
      if (entry) scheduleFaceMaskRefresh(entry, pawnGet(s, who, 'faceX'), pawnGet(s, who, 'faceY'), 120, pawnGet(s, who, 'toleranceFactor'));
    }

    function onFaceAimClick(who, e) {
      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const faceX = Math.round((u - 0.5) * 124);
      const faceY = Math.round((v - 1) * 148 + 8);
      playTriggerSound('click');
      const side = getEditableSideView(who);
      commitFaceAim(who, faceX, faceY, side ? side.view.faceScale : (pawnGet(stageState, who, 'faceScale') ?? PAWN_FACE_SCALE_DEFAULT));
    }

    function onFaceAimSlider(who) {
      const dom = pawnDomKey(who);
      const fx = parseInt(document.getElementById(`face-x-${dom}`)?.value, 10);
      const fy = parseInt(document.getElementById(`face-y-${dom}`)?.value, 10);
      const fs = (parseInt(document.getElementById(`face-s-${dom}`)?.value, 10) || 100) / 100;
      commitFaceAim(who, fx, fy, fs);
    }

    function resetFaceAim(who) {
      playTriggerSound('click');
      const side = getEditableSideView(who);
      if (side) {
        commitSideViewFaceAim(side, PAWN_FACE_X_DEFAULT, PAWN_FACE_Y_DEFAULT, PAWN_FACE_SCALE_DEFAULT);
        showToast(`↺ ${side.kind === 'right' ? '우측면' : '좌측면'} 표정 위치를 기본값으로 되돌렸습니다.`);
        return;
      }
      const keepStyle = pawnGet(stageState, who, 'faceStyle');
      PAWN_RIG_KEYS.forEach(k => pawnSet(stageState, who, k, PAWN_RIG_DEFAULTS[k]));
      pawnSet(stageState, who, 'faceStyle', clampPawnRigValue('faceStyle', keepStyle));
      syncLibraryPresetFromPawn(who, ['rig']);
      commitFaceAim(who, PAWN_FACE_X_DEFAULT, PAWN_FACE_Y_DEFAULT, PAWN_FACE_SCALE_DEFAULT);
      showToast(`↺ 표정 리깅을 정면 대칭 기본값(X ${PAWN_FACE_X_DEFAULT} · Y ${PAWN_FACE_Y_DEFAULT} · ${Math.round(PAWN_FACE_SCALE_DEFAULT * 100)}% · 입 60% · 곡률 35%)로 되돌렸습니다.`);
    }

    // ---- Unlimited extra stage pawns ----
    function addExtraPawn() {
      const s = stageState;
      if (!Array.isArray(s.extraPawns)) s.extraPawns = [];
      const p = createExtraPawn(s);
      s.extraPawns.push(p);
      playTriggerSound('click');
      commitStageChanges();
      showToast(`➕ [${p.name}]을(를) 무대에 추가했습니다. 무대 위에서 드래그해 위치를 옮길 수 있어요.`);
    }

    function deleteExtraPawn(id) {
      const s = stageState;
      const p = findExtraPawn(s, id);
      if (!p) return;
      s.extraPawns = s.extraPawns.filter(x => x.id !== id);
      playTriggerSound('click');
      commitStageChanges();
      showToast(`🗑️ [${p.name}]을(를) 무대에서 삭제했습니다. (Ctrl+Z로 되돌리기)`);
    }

    function updateExtraPawnField(id, field, value) {
      const p = findExtraPawn(stageState, id);
      if (!p) return;
      if (field === 'riser') p.riser = Math.max(0, Math.min(2, parseFloat(value) || 0));
      else if (field === 'gaze') p.gaze = ['front', 'left', 'right', 'back'].includes(value) ? value : 'front';
      else if (field === 'coat') p.coat = /^#[0-9a-f]{6}$/i.test(value) ? value : p.coat;
      commitStageChanges();
    }

    function buildExtraPawnCardHTML(p) {
      const id = p.id;
      const gazeOpts = MANUAL_GAZE_OPTIONS
        .map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
      return `
        <div id="xp-card-${id}" data-xp-id="${id}" class="p-2.5 rounded-2xl bg-white border-2 border-stone-800 space-y-2 shadow-[2px_2px_0px_#231f20]" ondragover="handlePawnCardDragOver(event)" ondrop="handlePawnCardDrop('${id}', event)">
          <div class="flex items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5 min-w-0 flex-1">
              <input id="xp-coat-${id}" type="color" value="${p.coat}" onchange="updateExtraPawnField('${id}','coat',this.value)" class="w-5 h-5 shrink-0 rounded cursor-pointer border border-stone-800 bg-white" title="의상 색" />
              <input id="input-pawn-name-${id}" type="text" maxlength="16" value="${escapePawnLabelText(p.name)}" onchange="updatePawnAssetFromUI('${id}')" class="flex-1 min-w-0 bg-white border-2 border-stone-800 rounded-lg px-2 py-0.5 text-xs text-stone-900 font-black" title="배역명" />
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button id="btn-sit-${id}" onclick="togglePawnSit('${id}')" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold">🧍 기립</button>
              <button id="btn-inv-${id}" onclick="togglePawnFaceInvert('${id}')" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-purple-100">⚡반전</button>
              <button onclick="deleteExtraPawn('${id}')" class="paper-btn px-1.5 py-0.5 rounded-lg text-[10.5px] font-extrabold text-rose-700" title="이 인물 삭제">🗑️</button>
            </div>
          </div>
          <div>
            <div class="text-[10.5px] text-stone-700 font-bold mb-1 flex justify-between">
              <span>표정 아이콘</span>
              <span id="lbl-emo-${id}" class="px-1.5 rounded bg-amber-200 border border-stone-800 text-stone-900 font-black">😐 무표정</span>
            </div>
            <div class="${EMOTION_GRID_CLASS}">${buildEmotionGridButtonsHTML(id, id)}</div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="text-[10.5px] text-stone-700 font-bold mb-0.5">${MANUAL_GAZE_LABEL}</div>
              <select id="xp-gaze-${id}" onchange="updateExtraPawnField('${id}','gaze',this.value)" class="w-full bg-white border-2 border-stone-800 rounded-lg px-2 py-1 text-xs text-stone-900 font-bold">${gazeOpts}</select>
            </div>
            <div>
              <div class="flex justify-between text-[10.5px] text-stone-700 font-bold mb-0.5">
                <span>🪵 단상 높이</span>
                <span id="xp-val-riser-${id}" class="font-mono-tech font-bold text-amber-800">0.0m</span>
              </div>
              <input id="xp-riser-${id}" type="range" min="0" max="2.0" step="0.2" value="0" oninput="updateExtraPawnField('${id}','riser',this.value)" />
            </div>
          </div>
          <div class="pt-2 border-t-2 border-dashed border-stone-300 space-y-1.5">
            <div class="flex items-center justify-between gap-1">
              <div class="text-[10.5px] text-stone-700 font-bold truncate">🖼️ 외형 <span id="lbl-pawn-asset-${id}" class="px-1 rounded bg-white border border-stone-800 text-stone-900 font-black">기본 나무말</span></div>
              <div class="flex items-center gap-1 shrink-0">
                <button onclick="document.getElementById('file-pawn-asset-${id}').click()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-amber-100">📁 외형 업로드</button>
                <button onclick="clearPawnAsset('${id}')" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold text-rose-700">✕ 기본말</button>
              </div>
              <input id="file-pawn-asset-${id}" type="file" accept="image/*" class="hidden" onchange="handlePawnAssetUpload('${id}', event)" />
            </div>
            <div id="pawn-asset-bar-${id}" class="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 min-h-[2.4rem]"></div>
            <div id="pawn-asset-opts-${id}" class="space-y-1.5">
              <div class="flex items-center justify-between gap-1 text-[10.5px] font-bold text-stone-700">
                <label class="flex items-center gap-1 cursor-pointer"><input id="chk-pawn-bgremove-${id}" type="checkbox" checked onchange="updatePawnAssetFromUI('${id}')" class="accent-amber-600" /><span>배경 투명화</span></label>
                <label class="flex items-center gap-1 cursor-pointer"><input id="chk-pawn-overlay-${id}" type="checkbox" checked onchange="updatePawnAssetFromUI('${id}')" class="accent-amber-600" /><span>😊 표정 합성</span></label>
                <button id="btn-pawn-flip-${id}" onclick="togglePawnImgFlip('${id}')" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold">↔ 반전</button>
              </div>
              <div>
                <div class="flex justify-between text-[10.5px] text-stone-700 font-bold mb-0.5"><span>크기</span><span id="val-pawn-scale-${id}" class="font-mono-tech font-bold text-amber-800">100%</span></div>
                <input id="slider-pawn-scale-${id}" type="range" min="60" max="160" step="5" value="100" oninput="updatePawnAssetFromUI('${id}')" />
              </div>
              <div id="pawn-face-aim-${id}"></div>
              <button onclick="applyPawnLookToAllSlides('${id}')" class="paper-btn w-full py-1 rounded-lg text-[10.5px] font-extrabold" title="이 인물이 등장하는 모든 장표에 외형·배역명·크기·표정 리깅을 적용">📑 전장표 일괄적용</button>
            </div>
          </div>
        </div>
      `;
    }

    function renderExtraPawnCards() {
      const list = document.getElementById('extra-pawns-list');
      if (!list) return;
      const pawns = stageState.extraPawns || [];
      const sig = pawns.map(p => p.id).join(',');
      if (list.dataset.sig !== sig) {
        list.dataset.sig = sig;
        list.innerHTML = pawns.length
          ? pawns.map(buildExtraPawnCardHTML).join('')
          : `<div class="px-2 py-2 rounded-xl border-2 border-dashed border-stone-400 text-[10.5px] text-stone-500 font-bold text-center">아직 추가된 인물이 없습니다 · [➕ 무대 인물 추가]를 눌러 보세요</div>`;
      }
      const countLbl = document.getElementById('lbl-extra-pawn-count');
      if (countLbl) countLbl.textContent = `${pawns.length}명`;
      pawns.forEach(p => {
        const id = p.id;
        const setVal = (elId, v) => { const el = document.getElementById(elId); if (el && document.activeElement !== el && String(el.value) !== String(v)) el.value = v; };
        setVal(`xp-coat-${id}`, p.coat);
        setVal(`xp-gaze-${id}`, p.gaze || 'front');
        setVal(`xp-riser-${id}`, p.riser || 0);
        const rv = document.getElementById(`xp-val-riser-${id}`);
        if (rv) rv.textContent = `${(p.riser || 0).toFixed(1)}m`;
        const sitBtn = document.getElementById(`btn-sit-${id}`);
        if (sitBtn) sitBtn.textContent = p.sit ? '🪑 착석중' : '🧍 기립';
        syncEmotionGrid(id, p.emo);
      });
    }

    // ---- Footer dock minimize ----
    const FOOTER_MIN_KEY = 'tooFarStage_footerMin_v1';
    let footerMinimized = false;

    function loadFooterMinimizedPref() {
      try { footerMinimized = localStorage.getItem(FOOTER_MIN_KEY) === '1'; } catch (e) {}
      applyFooterMinimizedUI();
    }

    function toggleFooterMinimized() {
      playTriggerSound('click');
      footerMinimized = !footerMinimized;
      try { localStorage.setItem(FOOTER_MIN_KEY, footerMinimized ? '1' : '0'); } catch (e) {}
      applyFooterMinimizedUI();
    }

    function applyFooterMinimizedUI() {
      const cleanOn = typeof isClean !== 'undefined' && isClean;
      document.getElementById('ui-ppt-navbar')?.classList.toggle('hidden', footerMinimized || cleanOn);
      document.getElementById('footer-script-row')?.classList.toggle('hidden', footerMinimized);
      document.getElementById('footer-slim-bar')?.classList.toggle('hidden', !footerMinimized);
      const deck = document.getElementById('ui-right-deck');
      if (deck) {
        deck.classList.toggle('bottom-32', !footerMinimized);
        deck.classList.toggle('bottom-14', footerMinimized);
      }
      const btn = document.getElementById('btn-footer-minimize');
      if (btn) btn.textContent = footerMinimized ? '🔼 펼치기' : '🔽 최소화';
      refreshNavHud();
    }

    // ============================================================================
    // MINI NAVIGATION HUD (#ui-nav-hud): mode badge · direction pad · zoom/reset · toggles
    // ============================================================================
    let navHudRepeatTimer = null;
    let navHudRepeatDelay = null;
    let navHudSig = '';

    const NAV_SHORTCUT_ROWS = [
      ['💡 조명 (선택 채널)', ''],
      ['J / K', '이전 / 다음 조명 채널 선택'],
      ['L', '선택 조명 켜기 / 끄기'],
      ['Ctrl + ↑ / ↓', '밝기 ±10% (Shift 함께: ±1%)'],
      ['Ctrl + ← / →', '빔 크기 줄이기 / 키우기'],
      ['S', '솔로 (이 조명만 보기)'],
      ['M', '뮤트 켜기 / 끄기'],
      ['X', '효과 순환 (펌프·스트로브·스윕…)'],
      ['N', '새 조명 추가'],
      ['D / Shift + D', '조명 복제 / 좌우 대칭 복제'],
      ['Ctrl + C / X / V', '조명 복사 / 잘라내기 / 새 채널로 붙여넣기'],
      ['Ctrl+Shift+C / V', '조명 룩만 복사 / 기존 조명에 덮어쓰기'],
      ['Shift + Delete', '선택 조명 삭제'],
      ['Shift + B', '전체 암전 (모든 조명 끄기)'],
      ['♟️ 인물 (선택 인물)', ''],
      ['Tab / Shift + Tab', '다음 / 이전 인물·소품 선택'],
      ['Ctrl + C / V', '인물 복사 / 같은 모습 새 인물로 붙여넣기'],
      ['; / \'', '이전 / 다음 표정 (24종)'],
      ['Shift + 1~6', '최근 표정 6개 바로 적용'],
      ['`', '기본 표정 (무표정)'],
      ['A', '앉기 / 서기'],
      ['/', '몸 방향 정면으로'],
      ['🎥 카메라 모드', ''],
      ['← →', '시점 수평 회전 (±5°)'],
      ['↑ ↓', '부감 각도 (±3.5°)'],
      ['+ / −', '줌 인 / 아웃'],
      ['0 · Space', '정면 기본 시점 리셋'],
      ['♟️ 배우·소품 선택 시', ''],
      ['방향키', '화면 기준 0.15m 이동'],
      ['Alt + 방향키', '0.03m 초미세 이동'],
      ['Esc · 빈 바닥 클릭', '선택 해제'],
      ['✋ 화면 이동', ''],
      ['Shift + 방향키', '화면 평행 이동 (±35px)'],
      ['우클릭 · 휠 · Space+드래그', '화면 끌어 옮기기'],
      ['📑 공통', ''],
      [', / .', '몸 회전 ±45° · 소품 ±15°'],
      ['G', '0.25m 격자 스냅'],
      ['V R T Q E', '카메라 프리셋 (팬 초기화)'],
      ['F', '전체 화면 켜기/끄기'],
      ['F1 · ?', '이 단축키 카드 열기/닫기'],
      ['✂️ 편집', ''],
      ['Ctrl+Z / Ctrl+Y', '실행 취소 / 다시 실행'],
      ['Ctrl+Shift+Z', '다시 실행'],
      ['Ctrl + C', '마지막에 고른 조명·인물·소품 복사 (없으면 장표)'],
      ['Ctrl + X', '조명·추가 인물·소품 잘라내기'],
      ['Ctrl + V', '붙여넣기 (다른 장표에도)'],
      ['Delete · Backspace', '선택 인물·소품 지우기'],
      ['💾 파일', ''],
      ['Ctrl + S', '프로젝트 저장 (같은 이름 덮어쓰기)'],
      ['Ctrl+Shift+S', '다른 이름으로 저장'],
      ['Ctrl + O', '프로젝트 폴더 열기'],
      ['🎬 연속 컷 제작', ''],
      ['Ctrl + D', '현재 장표 복제 (다음 컷)'],
      ['[ / ] · PgUp PgDn', '이전 / 다음 장표'],
      ['Home / End', '첫 장표 / 마지막 장표'],
      ['1 ~ 9', '해당 번호 장표로 이동'],
      ['P', '현재 컷 PNG 촬영 (1920×1080)'],
      ['Shift + P', '모든 장표 PNG 일괄 촬영'],
      ['H', '촬영 클린 뷰 켜기/끄기'],
      ['B · I', '흰 바탕↔암전 모드 · 클라이맥스 반전'],
      ['Esc', '팝업 닫기 → 선택 해제']
    ];

    function ensureNavHud() {
      ensureCaptureToolbar();
      if (document.getElementById('ui-nav-hud')) return;
      const padBtn = (act, label, title, extra = '') =>
        `<button type="button" tabindex="-1" data-nav="${act}" title="${title}" class="paper-btn h-7 rounded-lg text-[12px] font-black leading-none ${extra}">${label}</button>`;
      const hud = document.createElement('div');
      hud.id = 'ui-nav-hud';
      hud.className = 'paper-card fixed left-3 bottom-36 z-30 w-[152px] rounded-2xl p-2 space-y-1.5 select-none transition-[bottom] duration-200';
      hud.innerHTML = `
        <button type="button" tabindex="-1" id="nav-hud-mode" onclick="setSelectedActor(null)" title="선택 해제 [Esc]"
          class="w-full px-1.5 py-1 rounded-lg border-2 border-stone-800 bg-sky-100 text-[10px] font-black text-stone-900 truncate">🎥 시점 조종 중</button>
        <div class="grid grid-cols-3 gap-1">
          ${padBtn('zoomIn', '➕', '줌 인 [+]')}
          ${padBtn('up', '↑', '위 [↑]', 'bg-amber-100')}
          ${padBtn('zoomOut', '➖', '줌 아웃 [−]')}
          ${padBtn('left', '←', '왼쪽 [←]', 'bg-amber-100')}
          ${padBtn('reset', '⟳', '정면 기본 시점 리셋 [0]')}
          ${padBtn('right', '→', '오른쪽 [→]', 'bg-amber-100')}
          <span></span>
          ${padBtn('down', '↓', '아래 [↓]', 'bg-amber-100')}
          <span></span>
        </div>
        <div class="grid grid-cols-3 gap-1">
          <button type="button" tabindex="-1" id="nav-hud-snap" onclick="toggleGridSnap()" title="0.25m 격자 자석 스냅 [G]" class="paper-btn py-0.5 rounded-md text-[9px] font-extrabold leading-tight">🧲<br>스냅[G]</button>
          <button type="button" tabindex="-1" id="nav-hud-ghost" onclick="toggleGhostTrail()" title="직전 장표 동선 잔상" class="paper-btn py-0.5 rounded-md text-[9px] font-extrabold leading-tight">👻<br>동선잔상</button>
          <button type="button" tabindex="-1" id="nav-hud-keys" onclick="toggleNavShortcutCard()" title="조작 단축키 보기" class="paper-btn py-0.5 rounded-md text-[9px] font-extrabold leading-tight">⌨️<br>단축키</button>
        </div>
      `;
      document.body.appendChild(hud);

      const card = document.createElement('div');
      card.id = 'ui-nav-shortcuts';
      card.className = 'hidden paper-card fixed left-[172px] bottom-36 z-30 w-[260px] rounded-2xl p-2.5 text-[10px] select-none';
      card.innerHTML = `
        <div class="flex items-center justify-between mb-1">
          <span class="font-black text-[11px] text-stone-900">⌨️ 조작 단축키</span>
          <button type="button" tabindex="-1" onclick="toggleNavShortcutCard(false)" class="paper-btn px-1.5 rounded-md text-[10px] font-black">✕</button>
        </div>
        <div class="space-y-0.5 max-h-[62vh] overflow-y-auto pr-1">
          ${NAV_SHORTCUT_ROWS.map(([k, d]) => d
            ? `<div class="flex justify-between gap-2"><span class="font-mono-tech font-black text-amber-800 shrink-0">${k}</span><span class="text-stone-700 font-bold text-right">${d}</span></div>`
            : `<div class="pt-1 font-black text-stone-900 border-b border-dashed border-stone-300">${k}</div>`).join('')}
        </div>
      `;
      document.body.appendChild(card);

      // Click = one step; press & hold = continuous repeat (mouse, pen and touch)
      hud.querySelectorAll('[data-nav]').forEach(btn => {
        const act = btn.getAttribute('data-nav');
        const fire = () => {
          if (act === 'zoomIn') nudgeCameraZoom(0.12);
          else if (act === 'zoomOut') nudgeCameraZoom(-0.12);
          else if (act === 'reset') resetCameraView();
          else navPadPress(act);
        };
        const stop = () => { clearTimeout(navHudRepeatDelay); clearInterval(navHudRepeatTimer); navHudRepeatDelay = null; navHudRepeatTimer = null; };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();             // keep keyboard focus off the button (Space / arrows stay stage shortcuts)
          stop();
          fire();
          if (act === 'reset') return;
          navHudRepeatDelay = setTimeout(() => { navHudRepeatTimer = setInterval(fire, 90); }, 350);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
      });
      refreshNavHud();
    }

    // ============================================================================
    // v1.0 STEP 3 — 1920×1080 PNG CUTS · BATCH EXPORT · CAPTURE TOOLBAR · SELECTION HUD
    // ============================================================================
    const XLINK_NS = 'http://www.w3.org/1999/xlink';
    const captureImageCache = new Map();
    let captureBusy = false;
    const waitFrame = () => new Promise(r => requestAnimationFrame(() => r()));

    function blobToDataUrlForCapture(blob) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(blob);
      });
    }

    // /assets/… (or any non-data:) image → data: URL, cached, so the SVG → canvas step never draws blanks
    async function inlineCaptureImageUrl(url) {
      if (captureImageCache.has(url)) return captureImageCache.get(url);
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`image ${res.status}`);
      const dataUrl = await blobToDataUrlForCapture(await res.blob());
      captureImageCache.set(url, dataUrl);
      return dataUrl;
    }

    // Stage SVG rendered in the shooting view → 16:9 frame cropped and scaled onto a 1920×1080 canvas
    async function renderStageToPngDataUrl() {
      const svg = document.getElementById('stage-svg');
      if (!svg) throw new Error('no stage');
      let clone;
      window.isExporting = true;
      try {
        renderDioramaStage();
        await waitFrame();
        await waitFrame();
        // Elements hidden by the page CSS (e.g. Tailwind "hidden") would reappear in a standalone SVG → drop them
        const dropped = [];
        svg.querySelectorAll('*').forEach(el => {
          if (getComputedStyle(el).display === 'none') { el.setAttribute('data-cap-drop', '1'); dropped.push(el); }
        });
        clone = svg.cloneNode(true);
        dropped.forEach(el => el.removeAttribute('data-cap-drop'));
      } finally {
        window.isExporting = false;
        renderDioramaStage();
      }
      clone.querySelectorAll('[data-cap-drop]').forEach(el => el.remove());

      for (const img of clone.querySelectorAll('image')) {
        const href = img.getAttribute('href') || img.getAttributeNS(XLINK_NS, 'href');
        if (!href || href.startsWith('data:')) continue;
        try {
          const dataUrl = await inlineCaptureImageUrl(new URL(href, location.href).href);
          img.setAttribute('href', dataUrl);
          img.removeAttributeNS(XLINK_NS, 'href');
        } catch (e) {
          img.remove();
        }
      }

      const { gx, gy, gw, gh } = getCaptureFrameRect();
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('xmlns:xlink', XLINK_NS);
      clone.setAttribute('viewBox', `${gx} ${gy} ${gw} ${gh}`);
      clone.setAttribute('width', String(CAPTURE_W));
      clone.setAttribute('height', String(CAPTURE_H));
      clone.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      clone.removeAttribute('class');
      const xml = new XMLSerializer().serializeToString(clone);
      const blobUrl = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
      try {
        const img = await loadImageFromDataUrl(blobUrl);
        const cv = document.createElement('canvas');
        cv.width = CAPTURE_W; cv.height = CAPTURE_H;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CAPTURE_W, CAPTURE_H);
        // the ⚡ 반전 [I] look comes from a CSS filter on the stage box, so it is applied here as well
        if (stageState.stageInvert) ctx.filter = 'invert(1) hue-rotate(180deg) contrast(1.15)';
        ctx.drawImage(img, 0, 0, CAPTURE_W, CAPTURE_H);
        ctx.filter = 'none';
        return cv.toDataURL('image/png');
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    }

    // exports/<folder>/<file>.png through the local server; plain browser download without it
    async function saveCutPng(dataUrl, fileName, folderName) {
      if (window.USE_LOCAL_FS) {
        const r = await fsPostJson('/api/export/png', { folderName, fileName, dataUrl }, 60000);
        if (r && r.ok) return { ok: true, saved: true, path: `exports/${folderName}/${fileName}.png` };
      }
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${fileName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return { ok: true, saved: false, path: `${fileName}.png` };
    }

    async function exportCurrentCutPNG(customIndex = null, opts = {}) {
      if (captureBusy && !opts.batch) { showToast('📸 촬영이 진행 중입니다. 잠시만 기다려 주세요.'); return null; }
      if (!opts.batch) captureBusy = true;
      const idx = customIndex ?? currentSlideIdx;
      const fileName = `cut_${String(idx + 1).padStart(3, '0')}`;
      const folder = captureSettings.exportFolderName || 'ep01';
      try {
        if (!opts.silent) playTriggerSound('click');
        const dataUrl = await renderStageToPngDataUrl();
        const r = await saveCutPng(dataUrl, fileName, folder);
        if (!opts.silent) {
          showToast(r.saved ? `📸 저장 완료: exports/${folder}/${fileName}.png`
            : `📸 ${fileName}.png 다운로드 (로컬 서버가 꺼져 있어 브라우저 다운로드로 저장했습니다)`);
        }
        return r;
      } catch (e) {
        showToast('⚠️ 컷을 촬영하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        return null;
      } finally {
        if (!opts.batch) captureBusy = false;
      }
    }

    async function exportAllSlidesPNG() {
      if (captureBusy) { showToast('📸 촬영이 진행 중입니다.'); return; }
      const raw = prompt('exports/ 안에 만들 폴더 이름 (같은 이름이면 덮어씁니다)', captureSettings.exportFolderName || 'ep01');
      if (raw === null) return;
      const folder = sanitizeExportFolderName(raw);
      if (!folder) { showToast('폴더 이름에는 한글·영문·숫자·공백·-·_ 만 쓸 수 있습니다.'); return; }
      captureSettings.exportFolderName = folder;
      saveCaptureSettings();
      if (typeof syncCurrentSlideState === 'function') syncCurrentSlideState();

      const back = currentSlideIdx;
      const cam = { ...viewCam };
      const pan = { x: editorState.camPanX, y: editorState.camPanY };
      const total = slides.length;
      let done = 0, savedToDisk = true;
      captureBusy = true;
      try {
        for (let i = 0; i < total; i++) {
          setCaptureProgress(`${i + 1}/${total}`);
          showToast(`🎞️ 일괄 촬영 중... (${i + 1} / ${total})`);
          goToSlide(i, false);
          await waitFrame();
          await waitFrame();
          const r = await exportCurrentCutPNG(i, { batch: true, silent: true });
          if (r) { done++; if (!r.saved) savedToDisk = false; }
        }
      } finally {
        goToSlide(back, false);
        Object.assign(viewCam, cam);
        editorState.camPanX = pan.x;
        editorState.camPanY = pan.y;
        updateOrbitBadgeUI();
        renderDioramaStage();
        captureBusy = false;
        setCaptureProgress(null);
      }
      playTriggerSound('click');
      showToast(savedToDisk ? `✅ 총 ${done}컷 출력 완료! (exports/${folder})` : `✅ 총 ${done}컷 다운로드 완료 (로컬 서버 없이 브라우저 다운로드)`);
    }

    // ---- top-bar shooting toolbar ----
    function ensureCaptureToolbar() {
      if (document.getElementById('ui-capture-toolbar')) return;
      const right = document.querySelector('#ui-top-bar > div:last-child');
      if (!right) return;
      const btn = (id, onclick, label, title, extra = '') =>
        `<button type="button" tabindex="-1" id="${id}" onclick="${onclick}" title="${title}" class="paper-btn px-2 py-1 rounded-xl text-[11px] font-extrabold whitespace-nowrap ${extra}">${label}</button>`;
      const bar = document.createElement('div');
      bar.id = 'ui-capture-toolbar';
      bar.className = 'tb-group paper-card rounded-2xl p-1 flex items-center gap-1';
      bar.setAttribute('data-guide', 'capture');
      bar.innerHTML = `
        <span class="tb-cap">촬영</span>
        ${btn('cap-btn-shot', 'exportCurrentCutPNG()', '컷 찍기', '지금 화면을 1920×1080 PNG로 저장 (P)', 'btn-primary')}
        ${btn('cap-btn-all', 'exportAllSlidesPNG()', '전체', '모든 장표를 순서대로 PNG로 저장 (Shift+P)')}
        ${btn('cap-btn-guide', 'toggleCaptureGuide()', '16:9', '찍히는 영역(16:9) 테두리 보이기')}
        ${btn('cap-btn-names', 'toggleCaptureNameplates()', '이름표', '촬영할 때 인물 이름표도 넣기')}
        ${btn('cap-btn-clean', 'toggleCleanMode()', '클린뷰', '편집 도구를 숨기고 무대만 보기 (H)')}
      `;
      right.insertBefore(bar, document.getElementById('btn-help-top'));
      // the old 🎬 발표만 [H] button is the same toggle — keep one
      right.querySelectorAll('button[onclick="toggleCleanMode()"]').forEach(b => { if (!bar.contains(b)) b.style.display = 'none'; });
      // clean view keeps only a small, faint way back
      const cleanHud = document.getElementById('clean-mode-hud');
      if (cleanHud) {
        cleanHud.innerHTML = `<button type="button" tabindex="-1" onclick="toggleCleanMode()" class="paper-btn px-2.5 py-1 rounded-xl bg-white font-extrabold text-[11px]" title="편집 화면으로 돌아가기">[H] 편집 복귀</button>`;
      }
      refreshCaptureToolbar();
    }

    let captureToolbarSig = '';
    function refreshCaptureToolbar() {
      if (!document.getElementById('ui-capture-toolbar')) return;
      const sig = [captureSettings.showGuide16x9, captureSettings.includeNameplates, captureSettings.cleanViewMode].join('|');
      if (sig === captureToolbarSig) return;
      captureToolbarSig = sig;
      document.getElementById('cap-btn-guide')?.classList.toggle('bg-amber-300', captureSettings.showGuide16x9);
      document.getElementById('cap-btn-names')?.classList.toggle('bg-amber-300', captureSettings.includeNameplates);
      document.getElementById('cap-btn-clean')?.classList.toggle('bg-amber-300', captureSettings.cleanViewMode);
    }

    function setCaptureProgress(text) {
      const b = document.getElementById('cap-btn-all');
      if (!b) return;
      b.innerHTML = text ? `<span class="font-mono-tech">${text}</span>` : '전체';
      b.classList.toggle('bg-amber-300', !!text);
    }

    function toggleCaptureGuide() {
      captureSettings.showGuide16x9 = !captureSettings.showGuide16x9;
      saveCaptureSettings();
      playTriggerSound('click');
      renderDioramaStage();
      showToast(captureSettings.showGuide16x9 ? '📐 16:9 유튜브 프레임 가이드 ON (촬영되는 영역 = 노란 점선 안)' : '📐 16:9 가이드 OFF');
    }

    function toggleCaptureNameplates() {
      captureSettings.includeNameplates = !captureSettings.includeNameplates;
      saveCaptureSettings();
      playTriggerSound('click');
      renderDioramaStage();
      showToast(captureSettings.includeNameplates ? '🏷️ 클린 뷰·PNG 촬영에 이름표 포함' : '🏷️ 클린 뷰·PNG 촬영에서 이름표 숨김');
    }

    // ---- selection quick HUD (bottom centre, just above the script bar) ----
    let selectionHudSig = '';
    function refreshSelectionHud() {
      let hud = document.getElementById('ui-selection-hud');
      if (!hud) {
        hud = document.createElement('div');
        hud.id = 'ui-selection-hud';
        hud.className = 'hidden paper-card fixed left-1/2 -translate-x-1/2 z-30 rounded-2xl px-2 py-1 flex items-center gap-1.5 text-[11px] text-stone-900 select-none whitespace-nowrap';
        hud.addEventListener('mousedown', (e) => e.preventDefault());   // keep keyboard focus on the stage
        document.body.appendChild(hud);
      }
      const id = editorState.selectedActorId;
      const cleanOn = (typeof isClean !== 'undefined' && isClean) || captureSettings.cleanViewMode;
      const visible = !!id && !cleanOn && viewportDisplayMode !== 'plot2d' && isSelectableIdPresent(stageState, id);
      const footer = document.getElementById('ui-bottom-footer');
      const bottom = footer ? Math.max(12, window.innerHeight - footer.getBoundingClientRect().top + 8) : 150;
      hud.style.bottom = `${Math.round(bottom)}px`;
      if (!visible) { hud.classList.add('hidden'); selectionHudSig = ''; return; }
      hud.classList.remove('hidden');

      const who = typeof selectedActorToWho === 'function' ? selectedActorToWho(id) : null;
      const cp = isCustomPropId(id) ? findCustomProp(stageState, id) : null;
      const b = (onclick, label, title, extra = '') =>
        `<button type="button" tabindex="-1" onclick="${onclick}" title="${title}" class="paper-btn px-1.5 py-0.5 rounded-lg text-[11px] font-extrabold ${extra}">${label}</button>`;
      let sig, html;
      if (who) {
        const emo = normalizeEmotionKey(pawnGet(stageState, who, 'emo') || 'neutral');
        const facing = normalizeBodyFacing(pawnGet(stageState, who, 'bodyFacing') || 0);
        const name = pawnDisplayName(who);
        sig = ['p', id, emo, facing, name, captureSettings.recentEmotions.join(',')].join('|');
        if (sig !== selectionHudSig) {
          html = `
            <span class="px-2 py-0.5 rounded-lg bg-amber-100 border-2 border-stone-800 font-black">● ${escapePawnLabelText(name)} <span class="text-stone-400">|</span> 표정: ${EMOTION_ICONS[emo]} ${EMOTION_LABELS[emo]} <span class="text-stone-400">|</span> 각도: <span class="font-mono-tech">${facing}°</span></span>
            ${captureSettings.recentEmotions.map(em => b(`setEmotion('${who}','${em}')`, EMOTION_ICONS[em] || '🙂', `${EMOTION_LABELS[em]} (최근 표정)`, em === emo ? 'bg-amber-300' : '')).join('')}
            <span class="w-px h-5 bg-stone-300"></span>
            ${b(`rotatePawnBodyFacing('${who}', -45)`, '↺ -45°', '반시계 45° [,]')}
            ${b(`rotatePawnBodyFacing('${who}', 45)`, '↻ +45°', '시계 45° [.]')}
          `;
        }
      } else if (cp) {
        sig = ['c', id, cp.name, cp.mode, cp.yaw, cp.flip].join('|');
        if (sig !== selectionHudSig) {
          html = `
            <span class="px-2 py-0.5 rounded-lg bg-amber-100 border-2 border-stone-800 font-black">🏷️ ${escapePawnLabelText(cp.name)} <span class="text-stone-400">|</span> ${cp.mode === 'panel' ? '🧱 3D 판넬' : '👁️ 빌보드'} <span class="text-stone-400">|</span> 각도: <span class="font-mono-tech">${cp.yaw}°</span></span>
            ${b('rotateSelectedActorFacing(-1)', '↺ -15°', '반시계 15° [,]')}
            ${b('rotateSelectedActorFacing(1)', '↻ +15°', '시계 15° [.]')}
            ${b(`updateCustomPropField('${id}','flip')`, '↔ 반전', '좌우 반전', cp.flip ? 'bg-amber-300' : '')}
          `;
        }
      } else {
        // built-in props (table, door …): name only
        const label = getSelectableActorLabel(stageState, id);
        sig = ['o', id, label].join('|');
        if (sig !== selectionHudSig) html = `<span class="px-2 py-0.5 rounded-lg bg-amber-100 border-2 border-stone-800 font-black">🪑 ${escapePawnLabelText(label)} · 방향키로 이동</span>`;
      }
      if (sig !== selectionHudSig) {
        selectionHudSig = sig;
        hud.innerHTML = html;
      }
    }

    // ---- ♟️ pawn cards: rarely-touched look / sheet / face settings folded into a closed accordion ----
    const pawnLookOpenDoms = new Set();
    function ensurePawnCardAccordions() {
      getAllPawnWhos().forEach(who => {
        const dom = pawnDomKey(who);
        const block = document.getElementById(`pawn-asset-bar-${dom}`)?.parentElement;
        if (!block || block.parentElement?.classList.contains('pawn-look-details')) return;
        const det = document.createElement('details');
        det.className = 'pawn-look-details rounded-xl border-2 border-stone-800 bg-white/70';
        det.open = pawnLookOpenDoms.has(dom);
        const summary = document.createElement('summary');
        summary.className = 'cursor-pointer select-none px-2 py-1 text-[10.5px] font-black text-stone-800 flex items-center justify-between gap-1';
        const paint = () => { summary.innerHTML = `<span>⚙️ 그림·얼굴 세부 설정</span><span class="text-amber-800">${det.open ? '[접기 ▴]' : '[펼치기 ▾]'}</span>`; };
        paint();
        det.appendChild(summary);
        det.addEventListener('toggle', () => {
          if (det.open) pawnLookOpenDoms.add(dom); else pawnLookOpenDoms.delete(dom);
          paint();
        });
        block.before(det);
        det.appendChild(block);
        block.classList.remove('pt-2', 'border-t-2', 'border-dashed', 'border-stone-300');
        block.classList.add('px-2', 'pb-2', 'pt-1');
      });
    }

    // Esc: close whatever popup is open first; returns true when something was closed
    function closeOpenPopups() {
      let closed = false;
      const card = document.getElementById('ui-nav-shortcuts');
      if (card && !card.classList.contains('hidden')) { toggleNavShortcutCard(false); closed = true; }
      if (document.getElementById('project-folder-picker')) { closeProjectFolderPicker(); closed = true; }
      const modal = document.getElementById('magic-sheet-modal');
      if (modal && !modal.classList.contains('hidden')) { closeMagicSheetModal(); closed = true; }
      return closed;
    }

    function toggleNavShortcutCard(force) {
      const card = document.getElementById('ui-nav-shortcuts');
      if (!card) return;
      const show = typeof force === 'boolean' ? force : card.classList.contains('hidden');
      card.classList.toggle('hidden', !show);
      document.getElementById('nav-hud-keys')?.classList.toggle('bg-amber-300', show);
    }

    function refreshNavHud() {
      refreshCaptureToolbar();
      refreshSelectionHud();
      const hud = document.getElementById('ui-nav-hud');
      if (!hud) return;
      const cleanOn = typeof isClean !== 'undefined' && isClean;
      const minimized = typeof footerMinimized !== 'undefined' && footerMinimized;
      const id = editorState.selectedActorId;
      const label = id ? getSelectableActorLabel(stageState, id) : '';
      const sig = [cleanOn, minimized, id, label, editorState.gridSnap, editorState.showGhostTrail].join('|');
      if (sig === navHudSig) return;
      navHudSig = sig;

      hud.classList.toggle('hidden', cleanOn);
      hud.classList.toggle('bottom-36', !minimized);
      hud.classList.toggle('bottom-16', minimized);
      const card = document.getElementById('ui-nav-shortcuts');
      if (card) {
        if (cleanOn) card.classList.add('hidden');
        card.classList.toggle('bottom-36', !minimized);
        card.classList.toggle('bottom-16', minimized);
      }

      const mode = document.getElementById('nav-hud-mode');
      if (mode) {
        mode.textContent = id ? `${isCustomPropId(id) ? '🏷️' : '♟️'} [${label}] 이동 [Esc]` : '🎥 시점 조종 중';
        mode.title = id ? '클릭하면 선택 해제 → 카메라 모드' : '배우·소품을 클릭하거나 Tab으로 선택하면 방향키로 이동합니다';
        mode.classList.toggle('bg-amber-300', !!id);
        mode.classList.toggle('bg-sky-100', !id);
      }
      document.getElementById('nav-hud-snap')?.classList.toggle('bg-amber-300', !!editorState.gridSnap);
      document.getElementById('nav-hud-ghost')?.classList.toggle('bg-amber-300', !!editorState.showGhostTrail);
    }

    // [⚖️ A·B 좌우 대칭 정렬]: B mirrors A across the centre line and both face each other
    function mirrorPawnsSymmetric() {
      const s = stageState;
      playTriggerSound('click');
      const ax = Number(s.ax) || 0;
      const target = clampStagePos(-ax, Number(s.az) || 0, s);
      setSelectableActorPos(s, 'pawnB', target.x, target.z);
      // Face each other with the whole body only (A on the left → A 90° right, B 270° left);
      // the eyes are not twisted toward each other — they reset to the manual 'front' (정면 고정)
      s.aGaze = 'front';
      s.bGaze = 'front';
      if (Math.abs(ax) < 0.05) {
        s.aBodyFacing = 0;
        s.bBodyFacing = 0;
      } else {
        s.aBodyFacing = ax < 0 ? 90 : 270;
        s.bBodyFacing = ax < 0 ? 270 : 90;
      }
      commitStageChanges();
      showToast(`⚖️ ${s.bName || '말 B'}을(를) ${s.aName || '말 A'}의 좌우 대칭 위치(x ${target.x.toFixed(2)}m)로 옮기고 서로 마주 보게 했습니다. (Ctrl+Z로 되돌리기)`);
    }

    // ---- Character pack (.json): every library character in one file ----
    function exportPawnCharacterPack() {
      const pawns = Object.values(globalPawnLibrary);
      if (pawns.length === 0) {
        showToast('캐릭터 보관함이 비어 있습니다. 먼저 📁 외형 업로드로 캐릭터를 등록해 주세요.');
        return;
      }
      playTriggerSound('click');
      savePawnLibraryNow();
      // Same shape as the face lab export: { version: 1, globalPawnLibrary: { [id]: entry } }
      const pack = { version: 1, format: PAWN_PACK_FORMAT, exportedAt: new Date().toISOString(), globalPawnLibrary: { ...globalPawnLibrary } };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tooFarStage_characterPack_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`📦 캐릭터 ${pawns.length}명을 캐릭터팩(.json)으로 저장했습니다.`);
    }

    function importPawnCharacterPack(e) {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result || '{}');
          const source = Array.isArray(parsed.pawns) ? parsed.pawns
            : parsed.globalPawnLibrary || parsed.assetBank || parsed;
          const before = new Set(Object.keys(globalPawnLibrary));
          const count = mergeIntoPawnLibrary(source);
          if (count === 0) {
            showToast('캐릭터 외형이 들어 있는 캐릭터팩 파일이 아닙니다.');
            return;
          }
          savePawnLibraryNow();
          // Equip right away: imported characters go onto pawns that still use the default wooden pawn
          // (A → B → extra pawns). Packs whose entries were already in the library just refresh them.
          const incomingIds = (Array.isArray(source) ? source : Object.entries(source).map(([k, v]) => ({ ...(v || {}), id: v?.id || k })))
            .map(e => e && String(e.id)).filter(id => id && globalPawnLibrary[id]);
          const queue = incomingIds.filter(id => !before.has(id));
          const equipped = [];
          getAllPawnWhos().forEach(who => {
            if (!queue.length || pawnGet(stageState, who, 'assetId')) return;
            const entry = globalPawnLibrary[queue.shift()];
            const slotLabel = pawnDisplayName(who);
            applyPawnLibraryEntryToPawn(who, entry);
            equipped.push(`${slotLabel} → ${entry.name}`);
          });
          // Pawns already wearing a refreshed character pick up its new rig
          getAllPawnWhos().forEach(who => {
            const id = pawnGet(stageState, who, 'assetId');
            if (id && before.has(id) && incomingIds.includes(id)) applyPawnLibraryEntryToPawn(who, globalPawnLibrary[id]);
          });
          playTriggerSound('click');
          commitStageChanges();
          showToast(equipped.length
            ? `📂 캐릭터 ${count}명을 보관함에 불러와 바로 장착했습니다 (${equipped.join(', ')}).`
            : `📂 캐릭터 ${count}명을 보관함에 불러왔습니다. 썸네일을 눌러 말에 장착하세요.`);
        } catch (err) {
          showToast('올바른 캐릭터팩 JSON 파일이 아닙니다.');
        }
      };
      reader.readAsText(file);
    }

    // Compact library toolbar injected at the top of the '♟️ 2. 나무 말' tab
    function ensurePawnLibraryToolbar() {
      if (document.getElementById('pawn-lib-toolbar')) return;
      const tab = document.getElementById('tab-pawns');
      if (!tab) return;
      const bar = document.createElement('div');
      bar.id = 'pawn-lib-toolbar';
      bar.className = 'px-3 py-2 rounded-xl bg-white border-2 border-stone-800 text-stone-900 text-xs font-bold flex items-center justify-between gap-1.5';
      bar.innerHTML = `
        <span class="shrink-0">🗂️ 캐릭터 보관함 <span id="lbl-pawn-lib-count" class="px-1 rounded bg-amber-200 border border-stone-800 font-black">0명</span></span>
        <div class="flex items-center gap-1">
          <button onclick="exportPawnCharacterPack()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-amber-100" title="보관함의 모든 캐릭터(투명 PNG·배역명·표정 위치·크기)를 한 파일로 저장">📦 캐릭터팩 저장(.json)</button>
          <button onclick="document.getElementById('file-pawn-pack').click()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold" title="캐릭터팩을 불러와 보관함에 병합">📂 캐릭터팩 불러오기</button>
          <button onclick="refreshAssetFoldersFromDisk()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-emerald-100" title="탐색기에서 assets/ 폴더에 넣거나 뺀 이미지를 바로 다시 읽어옵니다 (너먼연_실행.bat으로 연 경우)">🔄 폴더 새로고침</button>
        </div>
        <input id="file-pawn-pack" type="file" accept=".json,application/json" class="hidden" onchange="importPawnCharacterPack(event)" />
      `;
      const anchor = tab.firstElementChild;
      if (anchor) anchor.after(bar);
      else tab.prepend(bar);

      const sym = document.createElement('div');
      sym.id = 'pawn-symmetry-toolbar';
      sym.className = 'flex items-center gap-1.5';
      sym.innerHTML = `
        <button onclick="mirrorPawnsSymmetric()" class="paper-btn flex-1 px-2 py-1 rounded-lg text-[10.5px] font-extrabold bg-sky-100" title="말 B를 말 A의 좌우 대칭 위치(-A.x, A.z)로 옮기고 서로 마주 보게 정렬합니다">⚖️ A·B 좌우 대칭 정렬</button>
      `;
      bar.after(sym);
    }

    function getAllPawnWhos() {
      return ['A', 'B', ...(stageState.extraPawns || []).map(p => p.id)];
    }

    function renderPawnAssetBars() {
      const assets = Object.values(globalPawnLibrary);
      const countLbl = document.getElementById('lbl-pawn-lib-count');
      if (countLbl) countLbl.textContent = `${assets.length}명`;
      const libSig = assets.map(a => `${a.id}:${a.name}`).join(',');
      getAllPawnWhos().forEach(who => {
        const dom = pawnDomKey(who);
        const bar = document.getElementById(`pawn-asset-bar-${dom}`);
        if (!bar) return;
        const curId = pawnGet(stageState, who, 'assetId');
        const sig = `${libSig}|${curId || ''}`;
        if (bar.dataset.sig === sig) return;
        bar.dataset.sig = sig;
        if (assets.length === 0) {
          bar.innerHTML = `<span class="text-[10px] text-stone-500 font-bold leading-tight">등록된 외형 없음 · 카드에 이미지 드래그&드롭 가능</span>`;
          return;
        }
        bar.innerHTML = assets.map(a => {
          const active = a.id === curId;
          return `
            <span class="relative shrink-0 inline-block">
              <button onclick="selectPawnAsset('${who}','${a.id}')" title="${escapePawnLabelText(a.name)} · 표정 (${a.faceX}, ${a.faceY}) ${Math.round(a.faceScale * 100)}% · 크기 ${Math.round(a.scale * 100)}%"
                class="block w-8 h-8 rounded-lg border-2 ${active ? 'border-amber-500 ring-2 ring-amber-300' : 'border-stone-800'} bg-[#f7f3e8] overflow-hidden">
                <img src="${a.dataUrl}" class="w-full h-full object-contain pointer-events-none" draggable="false" />
              </button>
              <button onclick="deletePawnAsset('${a.id}')" title="보관함에서 삭제"
                class="absolute -top-1 -right-1 w-3.5 h-3.5 leading-none rounded-full bg-white border border-stone-800 text-[8px] font-black text-rose-700">✕</button>
            </span>
          `;
        }).join('');
      });
    }

    function syncPawnAssetControlsUI() {
      ensurePawnLibraryToolbar();
      renderExtraPawnCards();
      const s = stageState;
      getAllPawnWhos().forEach(who => {
        const dom = pawnDomKey(who);
        const asset = getPawnAssetFor(s, who);
        const nameEl = document.getElementById(`input-pawn-name-${dom}`);
        if (nameEl && document.activeElement !== nameEl) nameEl.value = pawnDisplayName(who);
        const bgEl = document.getElementById(`chk-pawn-bgremove-${dom}`);
        if (bgEl) bgEl.checked = pawnGet(s, who, 'bgRemove') !== false;
        const ovEl = document.getElementById(`chk-pawn-overlay-${dom}`);
        if (ovEl) ovEl.checked = pawnGet(s, who, 'overlayFace') !== false;
        ensureHairMaskToggle(who);
        const hmEl = document.getElementById(`chk-pawn-hairmask-${dom}`);
        if (hmEl) hmEl.checked = pawnGet(s, who, 'hairMask') !== false;
        const sc = Math.round((pawnGet(s, who, 'imgScale') ?? 1) * 100);
        const scEl = document.getElementById(`slider-pawn-scale-${dom}`);
        if (scEl && String(scEl.value) !== String(sc)) scEl.value = sc;
        const scVal = document.getElementById(`val-pawn-scale-${dom}`);
        if (scVal) scVal.textContent = `${sc}%`;
        const flipOn = !!pawnGet(s, who, 'imgFlip');
        const flipBtn = document.getElementById(`btn-pawn-flip-${dom}`);
        if (flipBtn) {
          flipBtn.classList.toggle('bg-amber-300', flipOn);
          flipBtn.classList.toggle('bg-white', !flipOn);
        }
        const invBtn = document.getElementById(`btn-inv-${dom}`);
        if (invBtn && !isMainPawnWho(who)) {
          invBtn.classList.toggle('bg-amber-300', !!pawnGet(s, who, 'inv'));
          invBtn.classList.toggle('bg-purple-100', !pawnGet(s, who, 'inv'));
        }
        const opts = document.getElementById(`pawn-asset-opts-${dom}`);
        if (opts) opts.classList.toggle('opacity-50', !asset);
        const status = document.getElementById(`lbl-pawn-asset-${dom}`);
        if (status) status.textContent = asset ? `🖼️ ${asset.name}` : '기본 나무말';
        updateFaceAimer(who);
      });
      renderPawnAssetBars();
      syncPawnFacingControls();
      ensurePawnCardAccordions();
    }

    // ============================================================================
    // PHASE 7-2 — WATERCOLOR BACKDROP & STICKER PROPS ('🏛️ 3. 무대·소품' tab)
    // ============================================================================
    const BACKDROP_MAX_W = 1280;
    const BACKDROP_JPEG_Q = 0.90;
    const PROP_ASSET_MAX_SIDE = 480;
    const PROP_PACK_FORMAT = 'tooFarStage-propPack';

    function makeShortAssetName(fileName, fallbackPrefix, kind) {
      const base = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
      const generic = /^(gemini|chatgpt|dall|midjourney|image|img|photo|screenshot|스크린샷|download|untitled|제목)/i.test(base);
      if (base && !generic && [...base].length <= 10) return base;
      const used = new Set(Object.values(globalPropLibrary).filter(a => a.kind === kind).map(a => a.name));
      let n = 1;
      while (used.has(`${fallbackPrefix} ${n}`)) n++;
      return `${fallbackPrefix} ${n}`;
    }

    // Backdrop: ≤ 1280 px wide JPEG (q 0.88) + average colour of the outer 10 % columns → side-wall tint
    async function processBackdropImage(imgEl) {
      const ratio = Math.min(1, BACKDROP_MAX_W / imgEl.naturalWidth);
      const w = Math.max(1, Math.round(imgEl.naturalWidth * ratio));
      const h = Math.max(1, Math.round(imgEl.naturalHeight * ratio));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgEl, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      const band = Math.max(1, Math.round(w * 0.1));
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x++) {
          if (x >= band && x < w - band) { x = w - band - 1; continue; }
          const o = (y * w + x) * 4;
          r += px[o]; g += px[o + 1]; b += px[o + 2]; n++;
        }
      }
      const tintColor = n ? `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})` : null;
      const dataUrl = cv.toDataURL('image/jpeg', BACKDROP_JPEG_Q);
      return { dataUrl, rawDataUrl: dataUrl, aspect: w / h, tintColor };
    }

    // Sticker prop: ≤ 480 px, outer flood fill (ΔE ≤ 42) + grey floor shadow + < 0.2 % specks + 1 px feather,
    // then auto-trim to the alpha > 40 box (+2 px) — thick black outlines protect the light interior
    async function processCustomPropImage(imgEl) {
      const ratio = Math.min(1, PROP_ASSET_MAX_SIDE / Math.max(imgEl.naturalWidth, imgEl.naturalHeight));
      const w = Math.max(1, Math.round(imgEl.naturalWidth * ratio));
      const h = Math.max(1, Math.round(imgEl.naturalHeight * ratio));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgEl, 0, 0, w, h);
      const rawDataUrl = cv.toDataURL('image/png');
      const imgData = ctx.getImageData(0, 0, w, h);
      const bbox = removeOuterBackgroundFromImageData(imgData, w, h, { deltaE: 42, seedDeltaE: 42, noiseRatio: 0.002 });
      ctx.putImageData(imgData, 0, 0);
      let clean = cv;
      if (bbox) {
        const cw = bbox.maxX - bbox.minX + 1, ch = bbox.maxY - bbox.minY + 1;
        clean = document.createElement('canvas');
        clean.width = cw; clean.height = ch;
        clean.getContext('2d').drawImage(cv, bbox.minX, bbox.minY, cw, ch, 0, 0, cw, ch);
      }
      const baked = bakeStickerRimCanvas(clean);
      const cleanUrl = clean.toDataURL('image/png');
      // solid prop-shaped silhouette for the stage-light floor shadows (≤ 180 px, #14100d)
      let shadowSilhouetteUrl = null;
      try { shadowSilhouetteUrl = await generatePropShadowSilhouette(cleanUrl); } catch (e) {}
      return { dataUrl: cleanUrl, rawDataUrl, bakedStickerUrl: canvasToStickerDataUrl(baked), shadowSilhouetteUrl, aspect: baked.width / baked.height };
    }

    // ---- Die-cut sticker rim, baked once into the asset (no live SVG filter needed) ----
    //   8 px transparent margin · warm cream rim #fffdf8, 3.2 px, stamped 360° at several radii ·
    //   a faint warm-grey hairline just outside the rim keeps the cream edge readable on paper floors
    const STICKER_PAD_PX = 8;
    const STICKER_RIM_PX = 3.2;
    const STICKER_RIM_COLOR = '#fffdf8';

    function tintSilhouetteCanvas(src, color) {
      const t = document.createElement('canvas');
      t.width = src.width; t.height = src.height;
      const g = t.getContext('2d');
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, t.width, t.height);
      return t;
    }

    function bakeStickerRimCanvas(src) {
      const P = STICKER_PAD_PX, R = STICKER_RIM_PX;
      const out = document.createElement('canvas');
      out.width = src.width + P * 2; out.height = src.height + P * 2;
      const g = out.getContext('2d');
      const stamp = (sil, radius, stepDeg) => {
        for (let a = 0; a < 360; a += stepDeg) {
          const rad = (a * Math.PI) / 180;
          g.drawImage(sil, P + Math.cos(rad) * radius, P + Math.sin(rad) * radius);
        }
      };
      // hairline (anti-aliased outer edge) → cream rim filled from the inside out → the cut-out itself
      stamp(tintSilhouetteCanvas(src, 'rgba(120, 104, 88, 0.16)'), R + 0.9, 12);
      const cream = tintSilhouetteCanvas(src, STICKER_RIM_COLOR);
      [R * 0.35, R * 0.7, R].forEach((r, i) => stamp(cream, r, i === 2 ? 10 : 30));
      g.drawImage(src, P, P);
      return out;
    }

    let stickerWebpOk = null;
    function canvasToStickerDataUrl(cv) {
      if (stickerWebpOk === null) {
        try { stickerWebpOk = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'); } catch (e) { stickerWebpOk = false; }
      }
      return stickerWebpOk ? cv.toDataURL('image/webp', 0.92) : cv.toDataURL('image/png');
    }

    function loadImageFromDataUrl(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    }

    // Props with no baked rim yet (older library entries, images dropped into assets/props by hand) and
    // hand-dropped backdrops (no wall tint yet) are processed here and saved back (→ /api/assets/save).
    let stickerBakeRunning = false;
    async function bakeMissingPropStickers(announce = false) {
      if (stickerBakeRunning) return 0;
      stickerBakeRunning = true;
      let n = 0;
      try {
        for (const a of Object.values(globalPropLibrary)) {
          const loose = typeof isLooseDiskAsset === 'function' && isLooseDiskAsset(a.id);
          try {
            if (a.kind === 'backdrop') {
              if (!loose || a.tintColor) continue;
              const res = await processBackdropImage(await loadImageFromDataUrl(a.dataUrl));
              Object.assign(a, res);
              n++;
              continue;
            }
            if (a.bakedStickerUrl && !loose) continue;
            const img = await loadImageFromDataUrl(a.dataUrl);
            if (loose) {
              Object.assign(a, await processCustomPropImage(img));       // raw photo → cut-out + crop + rim
            } else {
              const cv = document.createElement('canvas');
              cv.width = img.naturalWidth; cv.height = img.naturalHeight;
              cv.getContext('2d').drawImage(img, 0, 0);
              const baked = bakeStickerRimCanvas(cv);
              a.bakedStickerUrl = canvasToStickerDataUrl(baked);
              a.aspect = baked.width / baked.height;
            }
            n++;
          } catch (e) { /* one broken image must not stop the others */ }
        }
      } finally {
        stickerBakeRunning = false;
      }
      if (n) {
        savePropLibraryNow();
        if (announce) showToast(`🏷️ 새로 들어온 소품·배경 ${n}개를 누끼·스티커 테두리 처리해 저장했습니다.`);
      }
      return n;
    }

    async function ingestDecorImageFile(kind, file) {
      if (!file || !/^image\//.test(file.type)) { showToast('이미지 파일(PNG/JPG/WebP)만 업로드할 수 있습니다.'); return; }
      try {
        showToast(kind === 'backdrop' ? '🖼️ 배경막 처리 중 (1280px JPEG · 벽면 톤 추출)...' : '🏷️ 소품 처리 중 (배경·그림자 제거 + 자동 크롭)...');
        const img = await loadImageFromFile(file);
        const res = kind === 'backdrop' ? await processBackdropImage(img) : await processCustomPropImage(img);
        const id = (kind === 'backdrop' ? 'bd-' : 'pa-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const entry = normalizePropLibraryEntry({
          id, kind,
          name: makeShortAssetName(file.name, kind === 'backdrop' ? '배경' : '소품', kind),
          ...res
        });
        globalPropLibrary[id] = entry;
        savePropLibraryNow();
        playTriggerSound('click');
        if (kind === 'backdrop') {
          stageState.backdrop.assetId = id;
          commitStageChanges();
          showToast(`🖼️ [${entry.name}] 배경막을 보관함에 저장하고 뒷벽에 걸었습니다.`);
        } else {
          addCustomPropInstance(id, true);
          showToast(`🏷️ [${entry.name}] 소품을 보관함에 저장하고 무대에 올렸습니다. 드래그·방향키로 옮기세요.`);
        }
      } catch (e) {
        showToast('이미지를 불러오지 못했습니다.');
      }
    }

    function handleDecorUpload(kind, e) {
      const f = e.target.files?.[0];
      e.target.value = '';
      ingestDecorImageFile(kind, f);
    }

    function handleDecorDrop(kind, e) {
      const f = e.dataTransfer?.files?.[0];
      if (!f) return;
      e.preventDefault();
      e.stopPropagation();
      ingestDecorImageFile(kind, f);
    }

    // ---- Backdrop controls ----
    function setBackdropAsset(id) {
      if (id && !globalPropLibrary[id]) return;
      playTriggerSound('click');
      stageState.backdrop.assetId = id || null;
      commitStageChanges();
    }

    function updateBackdropField(field, value, isFinal = true) {
      const b = stageState.backdrop;
      if (field === 'opacity') b.opacity = Math.max(0.2, Math.min(1, Number(value) / 100));
      else if (field === 'lightReact') b.lightReact = Math.max(0, Math.min(1, Number(value) / 100));
      else if (field === 'sideWallTint') b.sideWallTint = !!value;
      else if (field === 'floorTheme') { b.floorTheme = FLOOR_THEMES.includes(value) ? value : 'wood'; playTriggerSound('click'); }
      if (isFinal) commitStageChanges();
      else { renderDioramaStage(); renderDecorPanel(); }
    }

    function applyBackdropToAllSlides() {
      const src = JSON.parse(JSON.stringify(stageState.backdrop));
      slides.forEach(sl => { if (sl.state) sl.state.backdrop = JSON.parse(JSON.stringify(src)); });
      playTriggerSound('click');
      syncCurrentSlideState();
      showToast(`📑 배경막·바닥 테마를 전체 ${slides.length}장에 적용했습니다.`);
    }

    function deletePropLibraryAsset(id) {
      const a = globalPropLibrary[id];
      if (!a) return;
      const what = a.kind === 'backdrop' ? '배경막' : '소품';
      if (!confirm(`보관함에서 [${a.name}] ${what}을(를) 삭제할까요?\n이 자산을 쓰는 모든 장표에서 함께 사라집니다.`)) return;
      delete globalPropLibrary[id];
      savePropLibraryNow();
      const clean = (st) => {
        if (!st) return;
        if (st.backdrop?.assetId === id) st.backdrop.assetId = null;
        if (Array.isArray(st.customProps)) st.customProps = st.customProps.filter(p => p.assetId !== id);
      };
      slides.forEach(sl => clean(sl.state));
      clean(stageState);
      if (editorState.selectedActorId && !isSelectableIdPresent(stageState, editorState.selectedActorId)) editorState.selectedActorId = null;
      commitStageChanges();
      showToast(`🗑️ [${a.name}] ${what}을(를) 보관함에서 삭제했습니다.`);
    }

    // ---- Custom prop instances ----
    function addCustomPropInstance(assetId, silent = false) {
      const asset = globalPropLibrary[assetId];
      if (!asset) return;
      const s = stageState;
      const spot = findFreeStageSpotForPawn(s);
      const cp = normalizeCustomProp({
        id: 'cp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        assetId, name: asset.name, x: spot.x, z: spot.z
      });
      s.customProps.push(cp);
      editorState.selectedActorId = cp.id;
      if (!silent) playTriggerSound('click');
      commitStageChanges();
      if (!silent) showToast(`🏷️ [${cp.name}]을(를) 무대에 올렸습니다. 드래그·방향키로 옮기고 , . 로 판넬 각도를 돌리세요.`);
    }

    function updateCustomPropField(id, field, value, isFinal = true) {
      const cp = findCustomProp(stageState, id);
      if (!cp) return;
      if (field === 'name') cp.name = String(value || '').trim().slice(0, 16) || '소품';
      else if (field === 'scale') cp.scale = Math.max(0.3, Math.min(2.5, Number(value) / 100));
      else if (field === 'yOffset') cp.yOffset = Math.max(0, Math.min(2.5, Number(value)));
      else if (field === 'yaw') cp.yaw = ((Math.round(Number(value)) % 360) + 360) % 360;
      else if (field === 'flip') cp.flip = !cp.flip;
      else if (field === 'style' && CUSTOM_PROP_STYLES.includes(value)) cp.style = value;
      else if (field === 'mode' && CUSTOM_PROP_MODES.includes(value)) cp.mode = value;
      else if (field === 'backside' && CUSTOM_PROP_BACKSIDES.includes(value)) cp.backside = value;
      else if (field === 'showStrut') cp.showStrut = !!value;
      else if (field === 'castShadow') cp.castShadow = !!value;
      if (['flip', 'style', 'mode', 'backside', 'showStrut', 'castShadow'].includes(field)) playTriggerSound('click');
      if (isFinal) commitStageChanges();
      else { renderDioramaStage(); renderDecorPanel(); }
    }

    function duplicateCustomProp(id) {
      const cp = findCustomProp(stageState, id);
      if (!cp) return;
      const copy = normalizeCustomProp({ ...cp, id: 'cp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), x: cp.x + 0.5 });
      const c = clampStagePos(copy.x, copy.z, stageState);
      copy.x = c.x;
      stageState.customProps.push(copy);
      editorState.selectedActorId = copy.id;
      playTriggerSound('click');
      commitStageChanges();
    }

    function deleteCustomProp(id) {
      const cp = findCustomProp(stageState, id);
      if (!cp) return;
      stageState.customProps = stageState.customProps.filter(p => p.id !== id);
      if (editorState.selectedActorId === id) editorState.selectedActorId = null;
      playTriggerSound('click');
      commitStageChanges();
      showToast(`🗑️ [${cp.name}]을(를) 무대에서 치웠습니다. (Ctrl+Z로 되돌리기)`);
    }

    function selectCustomPropFromCard(id, e) {
      if (e && e.target.closest('input, button, select, label')) return;
      setSelectedActor(id);
      renderDecorPanel();
    }

    // ---- Prop & backdrop pack (.json) ----
    function exportPropBackdropPack() {
      const n = Object.keys(globalPropLibrary).length;
      if (!n) { showToast('소품·배경 보관함이 비어 있습니다.'); return; }
      playTriggerSound('click');
      const pack = { version: 1, format: PROP_PACK_FORMAT, exportedAt: new Date().toISOString(), globalPropLibrary: { ...globalPropLibrary } };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tooFarStage_propPack_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`📦 소품·배경 ${n}개를 팩(.json)으로 저장했습니다.`);
    }

    function importPropBackdropPack(e) {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const n = mergeIntoPropLibrary(JSON.parse(ev.target?.result || '{}'));
          if (!n) { showToast('소품·배경이 들어 있는 팩 파일이 아닙니다.'); return; }
          savePropLibraryNow();
          playTriggerSound('click');
          renderDecorPanel(true);
          renderDioramaStage();
          showToast(`📂 소품·배경 ${n}개를 보관함에 불러왔습니다.`);
        } catch (err) {
          showToast('올바른 소품·배경팩 JSON 파일이 아닙니다.');
        }
      };
      reader.readAsText(file);
    }

    // ---- Panel UI (injected at the top of the '🏛️ 3. 무대·소품' tab) ----
    function ensureDecorPanel() {
      if (document.getElementById('decor-panel')) return;
      const tab = document.getElementById('tab-props');
      if (!tab) return;
      const wrap = document.createElement('div');
      wrap.id = 'decor-panel';
      wrap.className = 'space-y-3';
      const themeBtn = (key, label) => `<button id="btn-floor-${key}" onclick="updateBackdropField('floorTheme','${key}')" class="paper-btn py-1 rounded-lg text-[10.5px] font-extrabold">${label}</button>`;
      wrap.innerHTML = `
        <div class="px-3 py-2 rounded-xl bg-white border-2 border-stone-800 text-stone-900 text-xs font-bold flex items-center justify-between gap-1.5">
          <span class="shrink-0">🗂️ 소품·배경 보관함 <span id="lbl-prop-lib-count" class="px-1 rounded bg-amber-200 border border-stone-800 font-black">0개</span></span>
          <div class="flex items-center gap-1">
            <button onclick="exportPropBackdropPack()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-amber-100" title="보관함의 모든 배경막·소품을 한 파일로 저장">📦 소품·배경팩 저장(.json)</button>
            <button onclick="document.getElementById('file-prop-pack').click()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold">📂 소품·배경팩 불러오기</button>
            <button onclick="refreshAssetFoldersFromDisk()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-emerald-100" title="탐색기에서 assets/backdrops · assets/props 폴더에 넣거나 뺀 이미지를 바로 다시 읽어옵니다 (너먼연_실행.bat으로 연 경우)">🔄 폴더 새로고침</button>
          </div>
          <input id="file-prop-pack" type="file" accept=".json,application/json" class="hidden" onchange="importPropBackdropPack(event)" />
        </div>

        <div class="p-3 rounded-2xl bg-[#fdf6ec] border-2 border-stone-800 space-y-2 shadow-[2px_2px_0px_#231f20]" ondragover="handlePawnCardDragOver(event)" ondrop="handleDecorDrop('backdrop', event)">
          <div class="font-black text-stone-900 text-xs">🖼️ 배경막 · 바닥</div>
          <div class="flex flex-wrap items-center gap-1">
            <button onclick="document.getElementById('file-backdrop').click()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-amber-100">📁 배경막 업로드</button>
            <button onclick="setBackdropAsset(null)" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold text-rose-700">✕ 배경 해제</button>
            <button onclick="applyBackdropToAllSlides()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold">📑 전장표 일괄적용</button>
            <input id="file-backdrop" type="file" accept="image/*" class="hidden" onchange="handleDecorUpload('backdrop', event)" />
          </div>
          <div id="decor-backdrop-thumbs" class="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 min-h-[2.6rem]"></div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>배경 투명도</span><span id="val-bd-opacity" class="font-mono-tech text-amber-800">100%</span></div>
              <input id="bd-opacity" type="range" min="20" max="100" step="5" value="100" oninput="updateBackdropField('opacity', this.value, false)" onchange="updateBackdropField('opacity', this.value)" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>조명/암전 반응도</span><span id="val-bd-react" class="font-mono-tech text-amber-800">85%</span></div>
              <input id="bd-react" type="range" min="0" max="100" step="5" value="85" oninput="updateBackdropField('lightReact', this.value, false)" onchange="updateBackdropField('lightReact', this.value)" />
            </div>
          </div>
          <label class="flex items-center gap-1.5 text-[10.5px] font-bold text-stone-700 cursor-pointer">
            <input id="bd-sidewall" type="checkbox" checked onchange="updateBackdropField('sideWallTint', this.checked)" class="accent-amber-600" />양옆 벽면 톤 자동 연동
          </label>
          <div>
            <div class="text-[10px] text-stone-700 font-bold mb-0.5">무대 바닥 테마</div>
            <div class="grid grid-cols-3 gap-1">${themeBtn('wood', '🪵 기본 원목')}${themeBtn('watercolor', '🎨 수채화 페이퍼')}${themeBtn('blackbox', '⬛ 블랙박스')}</div>
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-[#f3f7ee] border-2 border-stone-800 space-y-2 shadow-[2px_2px_0px_#231f20]" ondragover="handlePawnCardDragOver(event)" ondrop="handleDecorDrop('prop', event)">
          <div class="flex items-center justify-between gap-1">
            <div class="font-black text-stone-900 text-xs">🧱 내 그림 소품 <span id="lbl-custom-prop-count" class="px-1 rounded bg-white border border-stone-800 font-black">0개</span></div>
            <button onclick="document.getElementById('file-custom-prop').click()" class="paper-btn px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-amber-100 shrink-0">📁 소품 이미지 업로드</button>
            <input id="file-custom-prop" type="file" accept="image/*" class="hidden" onchange="handleDecorUpload('prop', event)" />
          </div>
          <div class="text-[9.5px] text-stone-500 font-bold">썸네일을 누르면 무대 빈자리에 하나씩 올라갑니다 · 카드에 이미지를 끌어다 놓아도 됩니다</div>
          <div id="decor-prop-thumbs" class="grid grid-cols-6 gap-1.5"></div>
          <div id="decor-prop-list" class="space-y-2"></div>
        </div>
      `;
      tab.prepend(wrap);
    }

    let decorThumbSig = '';
    let decorListSig = '';
    function renderDecorPanel(force = false) {
      ensureDecorPanel();
      const s = stageState;
      if (!s.backdrop) return;
      const lib = Object.values(globalPropLibrary);
      const backdrops = lib.filter(a => a.kind === 'backdrop');
      const props = lib.filter(a => a.kind === 'prop');
      const cnt = document.getElementById('lbl-prop-lib-count');
      if (cnt) cnt.textContent = `${lib.length}개`;

      // Thumbnails (rebuilt only when the library or the active backdrop changes)
      const tSig = lib.map(a => `${a.id}:${a.name}`).join(',') + '|' + (s.backdrop.assetId || '');
      if (force || tSig !== decorThumbSig) {
        decorThumbSig = tSig;
        const bdBar = document.getElementById('decor-backdrop-thumbs');
        if (bdBar) bdBar.innerHTML = backdrops.length ? backdrops.map(a => `
          <span class="relative shrink-0 inline-block">
            <button onclick="setBackdropAsset('${a.id}')" title="${escapePawnLabelText(a.name)} 배경막 걸기"
              class="block w-14 h-9 rounded-md border-2 ${a.id === s.backdrop.assetId ? 'border-amber-500 ring-2 ring-amber-300' : 'border-stone-800'} overflow-hidden bg-white">
              <img src="${a.dataUrl}" class="w-full h-full object-cover pointer-events-none" draggable="false" />
            </button>
            <button onclick="deletePropLibraryAsset('${a.id}')" title="보관함에서 삭제" class="absolute -top-1 -right-1 w-3.5 h-3.5 leading-none rounded-full bg-white border border-stone-800 text-[8px] font-black text-rose-700">✕</button>
          </span>`).join('')
          : `<span class="text-[10px] text-stone-500 font-bold">등록된 배경막 없음 · 수채화 배경 이미지를 업로드해 보세요</span>`;
        const pBar = document.getElementById('decor-prop-thumbs');
        if (pBar) pBar.innerHTML = props.length ? props.map(a => `
          <span class="relative inline-block">
            <button onclick="addCustomPropInstance('${a.id}')" title="[${escapePawnLabelText(a.name)}] 무대에 올리기"
              class="block w-full aspect-square rounded-lg border-2 border-stone-800 bg-white overflow-hidden">
              <img src="${a.bakedStickerUrl || a.dataUrl}" class="w-full h-full object-contain pointer-events-none" draggable="false" />
            </button>
            <button onclick="deletePropLibraryAsset('${a.id}')" title="보관함에서 삭제" class="absolute -top-1 -right-1 w-3.5 h-3.5 leading-none rounded-full bg-white border border-stone-800 text-[8px] font-black text-rose-700">✕</button>
          </span>`).join('')
          : `<span class="col-span-6 text-[10px] text-stone-500 font-bold">등록된 소품 없음</span>`;
      }

      // Backdrop values
      const setVal = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el && String(el.value) !== String(v)) el.value = v; };
      const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
      setVal('bd-opacity', Math.round(s.backdrop.opacity * 100));
      setTxt('val-bd-opacity', `${Math.round(s.backdrop.opacity * 100)}%`);
      setVal('bd-react', Math.round(s.backdrop.lightReact * 100));
      setTxt('val-bd-react', `${Math.round(s.backdrop.lightReact * 100)}%`);
      const sw = document.getElementById('bd-sidewall');
      if (sw) sw.checked = s.backdrop.sideWallTint !== false;
      FLOOR_THEMES.forEach(k => document.getElementById(`btn-floor-${k}`)?.classList.toggle('bg-amber-300', s.backdrop.floorTheme === k));

      // Placed props list
      const placed = s.customProps || [];
      setTxt('lbl-custom-prop-count', `${placed.length}개`);
      const list = document.getElementById('decor-prop-list');
      if (!list) return;
      const lSig = placed.map(p => p.id).join(',');
      if (force || lSig !== decorListSig) {
        decorListSig = lSig;
        list.innerHTML = placed.length ? placed.map(cp => buildCustomPropCardHTML(cp)).join('')
          : `<div class="px-2 py-2 rounded-xl border-2 border-dashed border-stone-400 text-[10.5px] text-stone-500 font-bold text-center">이 장표에 올린 스티커 소품이 없습니다</div>`;
      }
      placed.forEach(cp => {
        const id = cp.id;
        const card = document.getElementById(`cp-card-${id}`);
        if (card) {
          const sel = editorState.selectedActorId === id;
          card.classList.toggle('ring-2', sel);
          card.classList.toggle('ring-amber-400', sel);
          card.classList.toggle('bg-amber-50', sel);
          card.classList.toggle('bg-white', !sel);
        }
        setVal(`cp-name-${id}`, cp.name);
        setVal(`cp-scale-${id}`, Math.round(cp.scale * 100));
        setTxt(`cp-val-scale-${id}`, `${Math.round(cp.scale * 100)}%`);
        setVal(`cp-y-${id}`, cp.yOffset);
        setTxt(`cp-val-y-${id}`, `${cp.yOffset.toFixed(2)}m`);
        setVal(`cp-yaw-${id}`, cp.yaw);
        setTxt(`cp-val-yaw-${id}`, `${cp.yaw}°`);
        document.getElementById(`cp-yaw-row-${id}`)?.classList.toggle('opacity-40', cp.mode !== 'panel');
        document.getElementById(`cp-panel-row-${id}`)?.classList.toggle('hidden', cp.mode !== 'panel');
        CUSTOM_PROP_STYLES.forEach(st => document.getElementById(`cp-style-${st}-${id}`)?.classList.toggle('bg-amber-300', cp.style === st));
        CUSTOM_PROP_MODES.forEach(m => document.getElementById(`cp-mode-${m}-${id}`)?.classList.toggle('bg-amber-300', cp.mode === m));
        CUSTOM_PROP_BACKSIDES.forEach(b => document.getElementById(`cp-backside-${b}-${id}`)?.classList.toggle('bg-amber-300', cp.backside === b));
        const strut = document.getElementById(`cp-strut-${id}`);
        if (strut) strut.checked = cp.showStrut !== false;
        const castSh = document.getElementById(`cp-shadow-${id}`);
        if (castSh) castSh.checked = cp.castShadow !== false;
        document.getElementById(`cp-flip-${id}`)?.classList.toggle('bg-amber-300', !!cp.flip);
      });
    }

    function buildCustomPropCardHTML(cp) {
      const id = cp.id;
      const asset = globalPropLibrary[cp.assetId];
      const btn = (field, val, label) => `<button id="cp-${field}-${val}-${id}" onclick="updateCustomPropField('${id}','${field}','${val}')" class="paper-btn py-0.5 rounded-md text-[10px] font-extrabold">${label}</button>`;
      return `
        <div id="cp-card-${id}" onclick="selectCustomPropFromCard('${id}', event)" class="p-2 rounded-xl bg-white border-2 border-stone-800 space-y-1.5 cursor-pointer">
          <div class="flex items-center gap-1.5">
            ${asset ? `<img src="${asset.bakedStickerUrl || asset.dataUrl}" class="w-7 h-7 object-contain rounded border border-stone-300 bg-[#faf7f0] shrink-0" draggable="false" />` : ''}
            <input id="cp-name-${id}" type="text" maxlength="16" value="${escapePawnLabelText(cp.name)}" onchange="updateCustomPropField('${id}','name',this.value)" class="flex-1 min-w-0 bg-white border-2 border-stone-800 rounded-lg px-2 py-0.5 text-xs font-black" />
            <button id="cp-flip-${id}" onclick="updateCustomPropField('${id}','flip')" class="paper-btn px-1.5 py-0.5 rounded-md text-[10px] font-extrabold" title="좌우 반전">↔</button>
            <button onclick="duplicateCustomProp('${id}')" class="paper-btn px-1.5 py-0.5 rounded-md text-[10px] font-extrabold" title="복제">📄</button>
            <button onclick="deleteCustomProp('${id}')" class="paper-btn px-1.5 py-0.5 rounded-md text-[10px] font-extrabold text-rose-700" title="무대에서 삭제">🗑️</button>
          </div>
          <div class="grid grid-cols-2 gap-1">
            ${btn('mode', 'panel', '🧱 3D 판넬')}${btn('mode', 'billboard', '👁️ 빌보드')}
          </div>
          <div class="grid grid-cols-3 gap-1">
            ${btn('style', 'sticker', '🏷️ 스티커')}${btn('style', 'clean', '✂️ 깔끔 누끼')}${btn('style', 'standee', '🪵 받침대')}
          </div>
          <label class="flex items-center gap-1 text-[10px] font-bold text-stone-700 cursor-pointer w-fit" title="무대 조명이 이 소품 모양 그대로 바닥 그림자를 드리웁니다 (러그·벽 장식처럼 그림자가 필요 없으면 끄세요)">
            <input id="cp-shadow-${id}" type="checkbox" ${cp.castShadow !== false ? 'checked' : ''} onchange="updateCustomPropField('${id}','castShadow',this.checked)" class="accent-amber-600" />🌑 조명 그림자
          </label>
          <div id="cp-panel-row-${id}" class="flex items-center gap-1">
            <span class="text-[10px] text-stone-700 font-bold shrink-0">뒷면</span>
            ${btn('backside', 'plywood', '🎭 극장 합판+지지대')}${btn('backside', 'double', '🔄 양면 스티커')}
            <label class="flex items-center gap-1 text-[10px] font-bold text-stone-700 cursor-pointer shrink-0 ml-auto" title="판넬 뒤쪽 나무 삼각 버팀목">
              <input id="cp-strut-${id}" type="checkbox" ${cp.showStrut !== false ? 'checked' : ''} onchange="updateCustomPropField('${id}','showStrut',this.checked)" class="accent-amber-600" />📐 삼각 지지대
            </label>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>크기</span><span id="cp-val-scale-${id}" class="font-mono-tech text-amber-800">100%</span></div>
              <input id="cp-scale-${id}" type="range" min="30" max="250" step="5" value="100" oninput="updateCustomPropField('${id}','scale',this.value,false)" onchange="updateCustomPropField('${id}','scale',this.value)" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>높이 Y</span><span id="cp-val-y-${id}" class="font-mono-tech text-amber-800">0.00m</span></div>
              <input id="cp-y-${id}" type="range" min="0" max="2.5" step="0.05" value="0" oninput="updateCustomPropField('${id}','yOffset',this.value,false)" onchange="updateCustomPropField('${id}','yOffset',this.value)" />
            </div>
            <div id="cp-yaw-row-${id}" title="판넬 모드에서만 적용 (, . 키 ±15°)">
              <div class="flex justify-between text-[10px] text-stone-700 font-bold"><span>각도</span><span id="cp-val-yaw-${id}" class="font-mono-tech text-amber-800">0°</span></div>
              <input id="cp-yaw-${id}" type="range" min="0" max="359" step="1" value="0" oninput="updateCustomPropField('${id}','yaw',this.value,false)" onchange="updateCustomPropField('${id}','yaw',this.value)" />
            </div>
          </div>
        </div>
      `;
    }

    function toggleStageClimaxInvert() {
      playTriggerSound('blackout');
      stageState.stageInvert = !stageState.stageInvert;
      commitStageChanges();
    }

    function setBackdropPreset(preset) {
      playTriggerSound('click');
      stageState.bgCustomUrl = null;
      stageState.bgPreset = preset;
      commitStageChanges();
    }

    function handleBackdropUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        stageState.bgCustomUrl = ev.target?.result || null;
        commitStageChanges();
      };
      reader.readAsDataURL(file);
    }

    function updateOrbitBadgeUI() {
      const badge = document.getElementById('stage-orbit-badge');
      const txt = document.getElementById('stage-orbit-text');
      if (!badge || !txt) return;
      const panned = Math.abs(editorState.camPanX) >= 2 || Math.abs(editorState.camPanY) >= 2;
      const isDefault = Math.abs(viewCam.yaw) < 1 && Math.abs(viewCam.pitch - 24) < 1 && Math.abs(viewCam.zoom - 1.0) < 0.02 && Math.abs(viewCam.panX) < 2 && Math.abs(viewCam.panY) < 2 && !panned;
      badge.classList.toggle('hidden', isDefault);
      txt.textContent = `🎥 시점 회전: ${Math.round(viewCam.yaw)}° / ${Math.round(viewCam.pitch)}° · ${viewCam.zoom.toFixed(1)}x${panned ? ' · ✋ 팬' : ''}`;
    }

    function setCameraFrame(frame, playSound = true) {
      if (playSound) playTriggerSound('click');
      // Every preset (V / R / T / Q / E) and the reset start from an un-panned view
      resetCamPan();
      ['full', 'backstage', 'side', 'zoomA', 'zoomB'].forEach(f => {
        document.getElementById(`cam-btn-${f}`)?.classList.toggle('active', f === frame);
      });

      const { halfD } = getStageHalfDims();
      if (frame === 'backstage') {
        viewCam = { yaw: 180, pitch: 20, zoom: 1.0, panX: 0, panY: 0 };
      } else if (frame === 'side') {
        viewCam = { yaw: -78, pitch: 18, zoom: 1.02, panX: 0, panY: 0 };
      } else if (frame === 'zoomA') {
        const pA = project3D(stageState.ax ?? -1.5, 0.85, (stageState.az ?? 0.25) * halfD);
        viewCam = { yaw: 0, pitch: 16, zoom: 1.55, panX: (800 - pA.screenX) * 0.65, panY: 35 };
      } else if (frame === 'zoomB') {
        const pB = project3D(stageState.bx ?? 1.5, 0.85, (stageState.bz ?? 0.25) * halfD);
        viewCam = { yaw: 0, pitch: 16, zoom: 1.55, panX: (800 - pB.screenX) * 0.65, panY: 35 };
      } else {
        viewCam = { yaw: 0, pitch: 24, zoom: 1.0, panX: 0, panY: 0 };
      }

      if (slides[currentSlideIdx]) slides[currentSlideIdx].camFrame = frame;
      updateOrbitBadgeUI();
      renderDioramaStage();
    }

