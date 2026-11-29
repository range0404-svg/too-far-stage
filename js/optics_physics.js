    // ============================================================================
    // 3. REAL-TIME ANIMATION LOOP, GROUP CHASE, SUBMASTERS & 3D SHADOW ENGINE
    // ============================================================================
    let animClockSec = 0;
    let lastRafMs = performance.now();
    let cueFadeState = null;

    function interpolateHexColor(hex1, hex2, t) {
      const c1 = (hex1 || '#ffffff').replace('#', '');
      const c2 = (hex2 || '#ffffff').replace('#', '');
      if (c1.length !== 6 || c2.length !== 6) return hex1 || '#ffffff';
      const r1 = parseInt(c1.slice(0, 2), 16), g1 = parseInt(c1.slice(2, 4), 16), b1 = parseInt(c1.slice(4, 6), 16);
      const r2 = parseInt(c2.slice(0, 2), 16), g2 = parseInt(c2.slice(2, 4), 16), b2 = parseInt(c2.slice(4, 6), 16);
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const b = Math.round(b1 + (b2 - b1) * t);
      return `rgb(${r},${g},${b})`;
    }

    function hasAnyActiveAnimation(s) {
      if (cueFadeState) return true;
      if (!s || (s.ambient ?? 100) >= 80 || !Array.isArray(s.lights)) return false;
      const hasGroupChase = Array.isArray(s.consoleGroups) && s.consoleGroups.some(g => g.chaseMode && g.chaseMode !== 'none');
      if (hasGroupChase) return true;
      return s.lights.some(f => isFixtureActive(f) && ((f.fxType && f.fxType !== 'none') || (f.type === 'led_bar' && f.ledCellMode === 'chase')));
    }

    function startAnimationLoop(nowMs) {
      const dt = Math.min(0.08, (nowMs - lastRafMs) / 1000);
      lastRafMs = nowMs;

      if (cueFadeState) {
        const elapsed = (nowMs - cueFadeState.startMs) / 1000;
        const rawT = Math.min(1, elapsed / Math.max(0.05, cueFadeState.duration));
        const easeT = rawT * rawT * (3 - 2 * rawT);

        stageState.ambient = Math.round(cueFadeState.fromAmbient + (cueFadeState.toAmbient - cueFadeState.fromAmbient) * easeT);
        stageState.cycIntensity = Math.round(cueFadeState.fromCycInt + (cueFadeState.toCycInt - cueFadeState.fromCycInt) * easeT);

        if (Array.isArray(stageState.lights)) {
          stageState.lights.forEach(f => {
            const startI = cueFadeState.fromLightMap[f.id] ?? 0;
            const endI = cueFadeState.toLightMap[f.id] ?? (f.intensity ?? 90);
            f.intensity = Math.round(startI + (endI - startI) * easeT);
          });
        }

        if (rawT >= 1) {
          cueFadeState = null;
          syncUIFromState();
        }
        renderDioramaStage();
      } else if (hasAnyActiveAnimation(stageState)) {
        animClockSec += dt;
        renderDioramaStage();
      }
      requestAnimationFrame(startAnimationLoop);
    }

    function getSubmasterContribution(fixId, state) {
      if (!Array.isArray(state?.submasters)) return 0;
      let maxSub = 0;
      state.submasters.forEach(sub => {
        const faderRatio = sub.flash ? 1.0 : ((sub.level || 0) / 100);
        if (faderRatio > 0 && sub.levels && sub.levels[fixId] > 0) {
          maxSub = Math.max(maxSub, sub.levels[fixId] * faderRatio);
        }
      });
      return maxSub;
    }

    function isFixtureActive(fix) {
      if (!fix) return false;
      if (soloLightId) return fix.id === soloLightId;
      if (soloAreaCode) return fix.areaCode === soloAreaCode;
      if (fix.muted) return false;
      const subBoost = getSubmasterContribution(fix.id, stageState);
      return !!fix.on || subBoost > 1;
    }

    function getGroupRuntimeInfo(fix, state) {
      if (!fix.groupId || !Array.isArray(state?.consoleGroups)) return { mult: 1.0, chaseMult: 1.0 };
      const grp = state.consoleGroups.find(g => g.id === fix.groupId);
      if (!grp) return { mult: 1.0, chaseMult: 1.0 };
      const mult = Math.max(0, Math.min(1, (grp.master ?? 100) / 100));

      const chaseMode = grp.chaseMode || 'none';
      if (chaseMode === 'none') return { mult, chaseMult: 1.0 };

      const members = (state.lights || [])
        .filter(f => f.groupId === grp.id)
        .map(f => ({ id: f.id, x: computeFixture3DStageSource(f, state).lx }))
        .sort((a, b) => a.x - b.x);
      const n = members.length;
      if (n <= 1) return { mult, chaseMult: 1.0 };

      const mIdx = Math.max(0, members.findIndex(m => m.id === fix.id));
      const cSpeed = Number(grp.chaseSpeed) || 1.2;
      const stepFloat = animClockSec * cSpeed * 2.5;
      let chaseMult = 1.0;

      if (chaseMode === 'seq') {
        const activePos = stepFloat % n;
        const dist = Math.min(Math.abs(mIdx - activePos), n - Math.abs(mIdx - activePos));
        chaseMult = Math.max(0.06, Math.exp(-dist * dist * 1.45));
      } else if (chaseMode === 'center') {
        const mid = (n - 1) / 2;
        const maxDist = Math.max(0.5, mid);
        const normFromCenter = Math.abs(mIdx - mid) / maxDist;
        const wavePos = 0.5 + 0.5 * Math.sin(stepFloat * Math.PI);
        const diff = Math.abs(normFromCenter - wavePos);
        chaseMult = Math.max(0.06, Math.exp(-diff * diff * 7.5));
      } else if (chaseMode === 'oddeven') {
        const beat = Math.floor(stepFloat) % 2;
        chaseMult = (mIdx % 2 === beat) ? 1.0 : 0.06;
      } else if (chaseMode === 'random') {
        const tick = Math.floor(stepFloat * 1.6);
        const hash = Math.sin((mIdx + 1) * 12.9898 + tick * 78.233) * 43758.5453;
        const frac = hash - Math.floor(hash);
        chaseMult = frac > 0.45 ? 1.0 : 0.08;
      }

      return { mult, chaseMult };
    }

    function getFixtureTargetPos(fix, state) {
      if (fix.target === 'B') return { x: state.bx, z: state.bz, riser: state.riserB || 0, label: '말B' };
      if (fix.target === 'center') return { x: 0.0, z: 0.12, riser: 0, label: '중앙' };
      if (fix.target === 'free') return { x: fix.focusX ?? 0.0, z: fix.focusZ ?? 0.15, riser: 0, label: '구역/자유' };
      return { x: state.ax, z: state.az, riser: state.riserA || 0, label: '말A' };
    }

    function getAnimatedFixtureRuntime(fix, state) {
      const baseTarg = getFixtureTargetPos(fix, state);
      const { mult: groupMult, chaseMult } = getGroupRuntimeInfo(fix, state);
      const subBoost = getSubmasterContribution(fix.id, state);
      const rawBase = fix.on ? (fix.intensity ?? 90) : 0;
      const baseIntensity = Math.max(rawBase * groupMult, subBoost) * chaseMult;

      const fx = fix.fxType || 'none';
      const speed = Number(fix.fxSpeed) || 1.0;
      const amp = (Number(fix.fxAmp) || 70) / 100;
      const phaseRad = ((Number(fix.fxPhase) || 0) * Math.PI) / 180;
      const omega = animClockSec * speed * Math.PI * 2 + phaseRad;
      const isMov = isMovingFixture(fix);
      const { halfW } = getStageHalfDims(state);

      let effIntensity = baseIntensity;
      let effColor = fix.color || '#fde68a';
      let effTargX = baseTarg.x;
      let effTargZ = baseTarg.z;
      let rotDeg = 0;

      if (fx === 'pump') {
        const wave = 0.5 + 0.5 * Math.sin(omega);
        const minFactor = Math.max(0.05, 1 - amp * 0.92);
        effIntensity = baseIntensity * (minFactor + (1 - minFactor) * Math.pow(wave, 1.5));
      } else if (fx === 'color_pump') {
        const col1 = fix.color || '#fde68a';
        const col2 = fix.color2 || '#38bdf8';
        if ((fix.colorPumpMode || 'bump') === 'bump') {
          effColor = Math.sin(omega) >= 0 ? col1 : col2;
        } else {
          const mixT = 0.5 + 0.5 * Math.sin(omega);
          effColor = interpolateHexColor(col1, col2, mixT);
        }
      } else if (fx === 'strobe') {
        const pulse = Math.sin(omega * 3.2);
        effIntensity = pulse > 0.15 ? baseIntensity : baseIntensity * 0.04;
      } else if (fx === 'spin' && isMov) {
        rotDeg = (animClockSec * speed * 65 + (Number(fix.fxPhase) || 0)) % 360;
      } else if (fx === 'sweep' && isMov) {
        effTargX = Math.max(-(halfW - 0.5), Math.min(halfW - 0.5, baseTarg.x + Math.sin(omega * 0.65) * (halfW * 0.52) * amp));
      } else if (fx === 'wave' && isMov) {
        effTargZ = Math.max(-0.85, Math.min(0.85, baseTarg.z + Math.sin(omega * 0.65) * 0.55 * amp));
      }

      return {
        intensity: effIntensity,
        color: effColor,
        targX: effTargX,
        targZ: effTargZ,
        riser: baseTarg.riser,
        rotDeg,
        chaseIndex: Math.floor((animClockSec * speed * 4) % 6)
      };
    }

    function computeFixture3DStageSource(fix, state) {
      const targ = getFixtureTargetPos(fix, state);
      const parsed = parseBattenCoord(fix.coord, state);
      const { halfD } = getStageHalfDims(state);

      if (parsed) {
        const dx = parsed.x - targ.x;
        const dz = (parsed.z - targ.z) * halfD;
        const horiz = Math.max(0.01, Math.hypot(dx, dz));
        return {
          lx: parsed.x,
          ly: parsed.y,
          lz: parsed.z,
          fx: targ.x,
          fz: targ.z,
          sinA: dx / horiz,
          cosA: dz / horiz,
          isSide: !!parsed.isSide,
          sideKey: parsed.sideKey || null,
          coordCode: parsed.code
        };
      }

      const azRad = ((fix.azimuth || 0) * Math.PI) / 180;
      const lx = targ.x + Math.sin(azRad) * 2.4;
      const lz = targ.z + (Math.cos(azRad) * 2.4) / halfD;
      const ly = 3.55;
      return {
        lx, ly, lz,
        fx: targ.x, fz: targ.z,
        sinA: Math.sin(azRad), cosA: Math.cos(azRad),
        isSide: false, sideKey: null,
        coordCode: 'B2-C'
      };
    }

    function computeFixtureSourceScreenPos(fix, state) {
      const src3D = computeFixture3DStageSource(fix, state);
      const { halfW, halfD } = getStageHalfDims(state);
      const clampedX = Math.max(-(halfW + 0.35), Math.min(halfW + 0.35, src3D.lx));
      const clampedZ = Math.max(-1.05, Math.min(1.25, src3D.lz));
      const p3 = project3D(clampedX, src3D.ly, clampedZ * halfD);
      const mountType = src3D.isSide ? 'side' : (fix.elevation === 'foot_25' ? 'foot' : 'batten');
      return {
        srcX: p3.screenX,
        srcY: p3.screenY,
        scale: p3.scale,
        worldX: clampedX,
        worldY: src3D.ly,
        worldZ: clampedZ * halfD,
        mountType,
        sideKey: src3D.sideKey,
        coordCode: src3D.coordCode
      };
    }

    function getFixtureBeamRadiiMeters(fix, distFactor = 1.0, state = stageState) {
      const dims = getStageHalfDims(state);
      const stageScaleRef = dims.width / DEFAULT_STAGE_W;
      const isBeam = fix.type === 'moving_beam';
      const isPar = fix.type === 'par';
      const isFollow = fix.type === 'follow_spot';
      const isLedBar = fix.type === 'led_bar';

      if (isFollow) {
        const irisRatio = Math.max(0.20, Math.min(1.0, (Number(fix.iris) || 65) / 100));
        const r = (0.45 + irisRatio * 1.15) * stageScaleRef;
        return { rxM: r, rzM: r * 0.85 };
      }

      if (isLedBar) {
        return { rxM: 1.65 * stageScaleRef, rzM: 0.48 * stageScaleRef };
      }

      const defaultDiameter = isBeam ? 0.95 : 2.35;
      const diameterMeters = Number(fix.spread) || defaultDiameter;
      const effDistFactor = fix.areaCode ? 1.0 : distFactor;
      const elevMult = fix.elevation === 'top90' ? 0.86 : 1.0;

      const rxM = (diameterMeters * 0.5) * effDistFactor * elevMult;
      const rzM = isPar ? rxM * 0.52 : rxM * 0.82;
      return { rxM, rzM };
    }

    function getEffectiveOpticalHeight(fix, src3D) {
      if (!src3D) return 3.55;
      return Math.max(0.14, src3D.ly);
    }

    function getAllStageSceneObjects(s) {
      const objs = [];
      objs.push({ id: 'pawnA', kind: 'pawn', label: '말A', x: s.ax, z: s.az, w: 0.55, h: 1.64, riser: s.riserA || 0, sit: !!s.aSit });
      objs.push({ id: 'pawnB', kind: 'pawn', label: '말B', x: s.bx, z: s.bz, w: 0.55, h: 1.64, riser: s.riserB || 0, sit: !!s.bSit });
      if (s.cOn) objs.push({ id: 'pawnC', kind: 'pawn', label: '말C', x: s.cx ?? -2.5, z: s.cz ?? -0.35, w: 0.55, h: 1.64, riser: 0, sit: false });
      if (s.dOn) objs.push({ id: 'pawnD', kind: 'pawn', label: '말D', x: s.dx ?? 2.5, z: s.dz ?? -0.35, w: 0.55, h: 1.64, riser: 0, sit: false });

      if (s.tableOn) objs.push({ id: 'table', kind: 'prop', propType: 'table', x: s.tableX ?? 0, z: s.tableZ ?? 0.32, w: 1.35, h: 0.85 });
      if (s.chairAOn) objs.push({ id: 'chairA', kind: 'prop', propType: 'chairA', x: s.chairAX ?? -1.1, z: s.chairAZ ?? 0.22, w: 0.52, h: 0.95 });
      if (s.chairBOn) objs.push({ id: 'chairB', kind: 'prop', propType: 'chairB', x: s.chairBX ?? 1.8, z: s.chairBZ ?? 0.22, w: 0.52, h: 0.95 });
      if (s.doorOn) objs.push({ id: 'door', kind: 'prop', propType: 'door', x: s.doorX ?? 0, z: s.doorZ ?? -0.68, w: 0.95, h: 2.2, doorOpen: s.doorOpen ?? 45 });
      if (s.wallOn) objs.push({ id: 'wall', kind: 'prop', propType: 'wall', x: s.wallX ?? 0, z: s.wallZ ?? 0.25, w: 0.55, h: 2.3 });
      return objs;
    }

    function evaluateFixtureHitOnObject(fix, obj, allObjs, state) {
      if (!isFixtureActive(fix)) return { hitFactor: 0, coverage: 0, occluded: false };
      const rt = getAnimatedFixtureRuntime(fix, state);
      const src3D = computeFixture3DStageSource(fix, state);
      const { halfD } = getStageHalfDims(state);
      const isMov = isMovingFixture(fix);
      const prismCount = (fix.type === 'moving_spot' || fix.type === 'moving_beam') ? (Number(fix.prism) || 1) : 1;

      const throwDist = Math.hypot(src3D.lx - src3D.fx, src3D.ly, (src3D.lz - src3D.fz) * halfD);
      const distFactor = fix.areaCode ? 1.0 : Math.max(0.72, Math.min(1.42, throwDist / 4.4));
      const { rxM, rzM } = getFixtureBeamRadiiMeters(fix, distFactor, state);

      const facets = [];
      if (prismCount > 1) {
        const prismOrbit = 0.52 * (rxM / 1.1);
        for (let p = 0; p < prismCount; p++) {
          const ang = (p / prismCount) * Math.PI * 2 + (rt.rotDeg * Math.PI) / 180;
          facets.push({
            fx: rt.targX + Math.cos(ang) * prismOrbit,
            fz: rt.targZ + (Math.sin(ang) * prismOrbit) / halfD
          });
        }
      } else {
        facets.push({ fx: rt.targX, fz: rt.targZ });
      }

      const poolRotRad = fix.type === 'par' ? -((Number(fix.parRot) || 0) * Math.PI) / 180 : 0;
      const cosP = Math.cos(poolRotRad);
      const sinP = Math.sin(poolRotRad);

      let minNormDist = Infinity;
      let dxFocus = 0;
      let dzFocus = 0;
      facets.forEach(fc => {
        const ddx = obj.x - fc.fx;
        const ddz = obj.z - fc.fz;
        const rx = ddx * cosP - ddz * sinP;
        const rz = ddx * sinP + ddz * cosP;
        const normD = Math.hypot(rx / Math.max(0.25, rxM), rz / Math.max(0.18, rzM));
        if (normD < minNormDist) {
          minNormDist = normD;
          dxFocus = ddx;
          dzFocus = ddz * halfD;
        }
      });

      const bodyPad = (obj.w || 0.45) * 0.24 / Math.max(0.45, rxM);
      const effNorm = Math.max(0, minNormDist - bodyPad);

      const supportsBlades = ['ellipsoidal', 'moving_spot', 'fresnel', 'par'].includes(fix.type);
      if (supportsBlades && fix.shutter) {
        const sh = fix.shutter;
        const sRad = -((Number(fix.shutterRot) || 0) * Math.PI) / 180;
        const cosS = Math.cos(sRad);
        const sinS = Math.sin(sRad);
        const rawDz = dzFocus / halfD;
        const locX = dxFocus * cosS - rawDz * sinS;
        const locZ = dxFocus * sinS + rawDz * cosS;

        const leftBound = -rxM * 1.15 * (1 - (sh.left || 0) / 48);
        const rightBound = rxM * 1.15 * (1 - (sh.right || 0) / 48);
        const topBound = -rzM * 1.25 * (1 - (sh.top || 0) / 48);
        const botBound = rzM * 1.25 * (1 - (sh.bottom || 0) / 48);
        if (locX < leftBound || locX > rightBound || locZ < topBound || locZ > botBound) {
          return { hitFactor: 0, coverage: 0, occluded: false };
        }
      }

      const isHardEdge = !fix.frost && (fix.type === 'ellipsoidal' || fix.type === 'moving_spot' || fix.type === 'moving_beam' || fix.type === 'follow_spot');
      const outerEdge = isHardEdge ? 1.12 : 1.22;
      const coreEdge = isHardEdge ? 0.68 : 0.45;

      let coverage = 0;
      if (effNorm <= coreEdge) {
        coverage = 1.0;
      } else if (effNorm < outerEdge) {
        const u = 1.0 - (effNorm - coreEdge) / (outerEdge - coreEdge);
        coverage = u * u * (3.0 - 2.0 * u);
      }

      if (coverage <= 0.004) return { hitFactor: 0, coverage: 0, occluded: false };

      let occluded = false;
      let occlusionMult = 1.0;
      if (fix.elevation !== 'top90') {
        const rayX = obj.x - src3D.lx;
        const rayZ = (obj.z - src3D.lz) * halfD;
        const rayDist = Math.hypot(rayX, rayZ);
        if (rayDist > 0.2) {
          for (const other of allObjs) {
            if (other.id === obj.id) continue;
            if ((obj.id === 'pawnA' && other.id === 'chairA' && state.aSit) ||
                (obj.id === 'chairA' && other.id === 'pawnA' && state.aSit) ||
                (obj.id === 'pawnB' && other.id === 'chairB' && state.bSit) ||
                (obj.id === 'chairB' && other.id === 'pawnB' && state.bSit)) continue;
            if (other.id === 'door' && (state.doorOpen ?? 45) > 35) continue;
            const oX = other.x - src3D.lx;
            const oZ = (other.z - src3D.lz) * halfD;
            const dot = (oX * rayX + oZ * rayZ) / (rayDist * rayDist);
            if (dot > 0.15 && dot < 0.94) {
              const closestX = src3D.lx + dot * rayX;
              const closestZ = src3D.lz * halfD + dot * rayZ;
              const perp = Math.hypot(other.x - closestX, other.z * halfD - closestZ);
              if (perp < (other.w || 0.55) * 0.62 && (other.h || 1.0) >= (obj.h || 1.0) * 0.48) {
                occluded = true;
                occlusionMult *= (src3D.isSide || fix.elevation === 'low10' || fix.elevation === 'foot_25') ? 0.35 : 0.58;
              }
            }
          }
        }
      }

      const finalHit = coverage * (rt.intensity / 100) * occlusionMult;
      const isPanTiltAnim = isMov && (fix.fxType === 'sweep' || fix.fxType === 'wave');
      const sweepDeflectX = isPanTiltAnim ? Math.max(-0.85, Math.min(0.85, (rt.targX - obj.x) * 0.48)) : 0;
      const sweepDeflectZ = isPanTiltAnim ? Math.max(-0.48, Math.min(0.48, (rt.targZ - obj.z) * 0.42)) : 0;
      const effRelX = (src3D.lx - obj.x) + sweepDeflectX;
      const effRelZ = ((src3D.lz - obj.z) * halfD) + sweepDeflectZ;
      const incAzimuthRad = Math.atan2(effRelX, effRelZ);
      const incAzimuthDeg = Math.round((incAzimuthRad * 180) / Math.PI);

      return {
        hitFactor: finalHit,
        coverage,
        occluded,
        incAzimuthRad,
        incAzimuthDeg,
        sweepDeflectX,
        sweepDeflectZ,
        src3D,
        color: rt.color,
        elevation: fix.elevation || 'std45',
        type: fix.type || 'fresnel'
      };
    }

    function build3DFloorGoboPatternSVG(gobo, cx, cz, rxM, rzM, rotDeg, color, opacity, focusVal) {
      if (!gobo || gobo === 'none') return '';
      const { halfD } = getStageHalfDims();
      const rotRad = (rotDeg * Math.PI) / 180;
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      const filterAttr = (focusVal ?? 85) < 55 ? 'filter="url(#gobo-soft-focus)"' : 'filter="url(#gobo-crisp-focus)"';

      const toFloorPt = (u, v) => {
        const lx = u * rxM;
        const lz = v * rzM;
        const rx = lx * cosR - lz * sinR;
        const rz = lx * sinR + lz * cosR;
        const p = project3D(cx + rx, 0, (cz + rz) * halfD);
        return `${p.screenX.toFixed(1)},${p.screenY.toFixed(1)}`;
      };

      const makeQuad = (u1, v1, u2, v2, u3, v3, u4, v4) =>
        `<polygon points="${toFloorPt(u1, v1)} ${toFloorPt(u2, v2)} ${toFloorPt(u3, v3)} ${toFloorPt(u4, v4)}" />`;

      let darkPolys = '';
      if (gobo === 'blinds') {
        for (let v = -1.05; v <= 1.05; v += 0.34) {
          darkPolys += makeQuad(-1.3, v - 0.08, 1.3, v - 0.08, 1.3, v + 0.08, -1.3, v + 0.08);
        }
      } else if (gobo === 'bars') {
        for (let u = -1.05; u <= 1.05; u += 0.32) {
          darkPolys += makeQuad(u - 0.06, -1.3, u + 0.06, -1.3, u + 0.06, 1.3, u - 0.06, 1.3);
        }
      } else if (gobo === 'grid') {
        for (let u = -0.9; u <= 0.9; u += 0.45) {
          darkPolys += makeQuad(u - 0.04, -1.3, u + 0.04, -1.3, u + 0.04, 1.3, u - 0.04, 1.3);
        }
        for (let v = -0.9; v <= 0.9; v += 0.45) {
          darkPolys += makeQuad(-1.3, v - 0.04, 1.3, v - 0.04, 1.3, v + 0.04, -1.3, v + 0.04);
        }
      } else if (gobo === 'breakup') {
        const shards = [
          [[-0.95, -0.75], [-0.25, -0.95], [-0.45, -0.15]],
          [[0.15, -0.90], [0.92, -0.55], [0.35, -0.12]],
          [[-0.85, 0.15], [-0.15, 0.05], [-0.42, 0.88]],
          [[0.10, 0.18], [0.88, 0.12], [0.48, 0.92]],
          [[-0.18, -0.35], [0.22, -0.25], [0.02, 0.32]]
        ];
        shards.forEach(tri => {
          darkPolys += `<polygon points="${tri.map(([u, v]) => toFloorPt(u, v)).join(' ')}" />`;
        });
      } else if (gobo === 'leaves') {
        const blades = [
          [[-0.95, -0.85], [-0.15, -0.22], [-0.35, -0.05]],
          [[0.95, -0.75], [0.18, -0.18], [0.35, 0.02]],
          [[-0.88, 0.72], [-0.12, 0.12], [-0.28, 0.32]],
          [[0.85, 0.78], [0.15, 0.15], [0.32, 0.35]],
          [[0.0, -1.05], [0.16, -0.15], [-0.16, -0.15]],
          [[0.0, 1.05], [0.16, 0.15], [-0.16, 0.15]]
        ];
        blades.forEach(tri => {
          darkPolys += `<polygon points="${tri.map(([u, v]) => toFloorPt(u, v)).join(' ')}" />`;
        });
      }

      return `
        <g ${filterAttr}>
          <g fill="#050408" opacity="${Math.min(0.84, opacity * 0.88).toFixed(2)}">
            ${darkPolys}
          </g>
        </g>
      `;
    }

    function buildObjectUprightSilhouetteSVG(obj) {
      if (obj.kind === 'pawn') {
        const sitY = obj.sit ? 24 : 0;
        const neckY = -88 + sitY;
        const headTopY = -146 + sitY;
        return `
          <path d="M -32 0
                   C -32 -12, -26 ${-44 + sitY}, -16 ${neckY}
                   C -26 ${neckY - 6}, -29 ${neckY - 22}, -26 ${neckY - 38}
                   C -21 ${headTopY}, 21 ${headTopY}, 26 ${neckY - 38}
                   C 29 ${neckY - 22}, 26 ${neckY - 6}, 16 ${neckY}
                   C 26 ${-44 + sitY}, 32 -12, 32 0
                   Z" />
        `;
      }
      if (obj.propType === 'table') {
        return `<path d="M -98 -68 L 98 -68 L 98 -48 L 82 -48 L 82 0 L 68 0 L 68 -48 L -68 -48 L -68 0 L -82 0 L -82 -48 L -98 -48 Z" />`;
      }
      if (obj.propType === 'chairA' || obj.propType === 'chairB') {
        return `<path d="M -26 -88 L 26 -88 L 26 -42 L 32 -42 L 32 0 L 20 0 L 20 -30 L -20 -30 L -20 0 L -32 0 L -32 -42 L -26 -42 Z" />`;
      }
      if (obj.propType === 'door') {
        return `<rect x="-54" y="-165" width="108" height="165" rx="6" />`;
      }
      return `<rect x="-20" y="-165" width="40" height="165" rx="5" />`;
    }

    function computeAffineMatrixFrom3Points(s0, s1, s2, d0, d1, d2) {
      const denom = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
      if (Math.abs(denom) < 0.0001) return null;
      const a = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / denom;
      const b = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / denom;
      const c = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / denom;
      const d = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / denom;
      const e = (d0.x * (s1.x * s2.y - s2.x * s1.y) + d1.x * (s2.x * s0.y - s0.x * s2.y) + d2.x * (s0.x * s1.y - s1.x * s0.y)) / denom;
      const f = (d0.y * (s1.x * s2.y - s2.x * s1.y) + d1.y * (s2.x * s0.y - s0.x * s2.y) + d2.y * (s0.x * s1.y - s1.x * s0.y)) / denom;
      return `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${e.toFixed(2)} ${f.toFixed(2)})`;
    }

    function buildProsceniumSideWallShadowSVG(obj, fix, src3D, shOpacity, col, hit = null) {
      if (!src3D) return '';
      const { halfW, halfD } = getStageHalfDims();
      const effLy = getEffectiveOpticalHeight(fix, src3D);
      const effLx = src3D.lx + (hit?.sweepDeflectX || 0);
      const effLzWorld = src3D.lz * halfD + (hit?.sweepDeflectZ || 0);
      const denomX = obj.x - effLx;
      if (Math.abs(denomX) < 0.35) return '';

      const wallX = denomX > 0 ? halfW : -halfW;
      const rawT = (wallX - effLx) / denomX;
      if (rawT <= 1.01 || rawT > 9.5) return '';

      const objBaseY = obj.riser || 0;
      const objTopY = objBaseY + (obj.sit ? 1.32 : (obj.h || 1.64));
      const yWallHead = effLy + rawT * (objTopY - effLy);
      if (yWallHead <= 0.02) return '';

      const tFloorHead = effLy > objTopY + 0.05 ? effLy / (effLy - objTopY) : Infinity;
      if (!src3D.isSide && fix.elevation !== 'low10' && tFloorHead < rawT * 0.96) return '';

      const objWz = obj.z * halfD;
      const zWallCenter = effLzWorld + rawT * (objWz - effLzWorld);
      if (zWallCenter < -(halfD + 0.6) || zWallCenter > (halfD + 0.6)) return '';

      const yWallFootRaw = effLy + rawT * (objBaseY - effLy);
      const cov = Math.max(0.01, Math.min(1, hit?.coverage ?? 1));
      const sizeScaleW = 0.78 + 0.22 * cov;
      const wallHalfZ = (obj.w || 0.55) * 0.50 * rawT * sizeScaleW;

      const d0 = project3D(wallX, yWallFootRaw, zWallCenter);
      const d1 = project3D(wallX, yWallFootRaw, zWallCenter + wallHalfZ);
      const d2 = project3D(wallX, yWallHead, zWallCenter);

      const mat = computeAffineMatrixFrom3Points(
        { x: 0, y: 0 },
        { x: 32, y: 0 },
        { x: 0, y: -146 },
        { x: d0.screenX, y: d0.screenY },
        { x: d1.screenX, y: d1.screenY },
        { x: d2.screenX, y: d2.screenY }
      );
      if (!mat) return '';

      const distFade = Math.max(0.36, 1.0 - (rawT - 1.0) * 0.12);
      const wallOp = Math.min(0.78, shOpacity * 0.90 * distFade);
      const penumbraAlpha = 0.64 * Math.pow(cov, 0.45);
      const umbraAlpha = 0.84 * Math.pow(cov, 1.15);
      const sil = buildObjectUprightSilhouetteSVG(obj);

      return `
        <g opacity="${wallOp.toFixed(2)}">
          <g transform="${mat}">
            <g fill="url(#sideWallShadowGrad)" opacity="${penumbraAlpha.toFixed(2)}" filter="url(#shadow-soft-penumbra)">${sil}</g>
            <g fill="url(#sideWallShadowGrad)" opacity="${umbraAlpha.toFixed(2)}" filter="url(#shadow-contact-umbra)">${sil}</g>
          </g>
        </g>
      `;
    }

    function buildProsceniumBackWallShadowSVG(obj, fix, src3D, shOpacity, col, hit = null) {
      if (!src3D) return '';
      const { halfW, halfD } = getStageHalfDims();
      const effLy = getEffectiveOpticalHeight(fix, src3D);
      const effLx = src3D.lx + (hit?.sweepDeflectX || 0);
      const effLzWorld = src3D.lz * halfD + (hit?.sweepDeflectZ || 0);
      const objWz = obj.z * halfD;
      const wallWz = -halfD;

      const denomZ = objWz - effLzWorld;
      if (denomZ >= -0.20) return '';
      const rawT = (wallWz - effLzWorld) / denomZ;
      if (rawT <= 1.01 || rawT > 5.5) return '';

      const objBaseY = obj.riser || 0;
      const objTopY = objBaseY + (obj.sit ? 1.32 : (obj.h || 1.64));
      const yWallHead = effLy + rawT * (objTopY - effLy);
      if (yWallHead <= 0.04) return '';

      const tFloorHead = effLy > objTopY + 0.05 ? effLy / (effLy - objTopY) : Infinity;
      if (fix.elevation !== 'foot_25' && tFloorHead < rawT * 0.96) return '';

      const xWallCenter = effLx + rawT * (obj.x - effLx);
      if (xWallCenter < -(halfW + 0.25) || xWallCenter > (halfW + 0.25)) return '';

      const yWallFootRaw = effLy + rawT * (objBaseY - effLy);
      const cov = Math.max(0.01, Math.min(1, hit?.coverage ?? 1));
      const sizeScaleW = 0.76 + 0.24 * cov;
      const wallHalfX = (obj.w || 0.55) * 0.50 * rawT * sizeScaleW;

      const d0 = project3D(xWallCenter, yWallFootRaw, wallWz);
      const d1 = project3D(xWallCenter + wallHalfX, yWallFootRaw, wallWz);
      const d2 = project3D(xWallCenter, yWallHead, wallWz);

      const mat = computeAffineMatrixFrom3Points(
        { x: 0, y: 0 },
        { x: 32, y: 0 },
        { x: 0, y: -146 },
        { x: d0.screenX, y: d0.screenY },
        { x: d1.screenX, y: d1.screenY },
        { x: d2.screenX, y: d2.screenY }
      );
      if (!mat) return '';

      const distFade = Math.max(0.34, 1.0 - (rawT - 1.0) * 0.15);
      const wallOp = Math.min(0.80, shOpacity * 0.92 * distFade);
      const sil = buildObjectUprightSilhouetteSVG(obj);

      return `
        <g opacity="${wallOp.toFixed(2)}">
          <g transform="${mat}">
            <g fill="url(#wallShadowGrad)" opacity="${(0.68 * Math.pow(cov, 0.45)).toFixed(2)}" filter="url(#shadow-soft-penumbra)">${sil}</g>
            <g fill="url(#wallShadowGrad)" opacity="${(0.84 * Math.pow(cov, 1.15)).toFixed(2)}" filter="url(#wall-shadow-blur)">${sil}</g>
          </g>
        </g>
      `;
    }

    function buildProjectedFloorSilhouetteShadowSVG(obj, oProj, fix, shOpacity, src3D, hit = null) {
      const { halfW, halfD } = getStageHalfDims();
      const lx = (src3D?.lx ?? 0) + (hit?.sweepDeflectX || 0);
      const ly = getEffectiveOpticalHeight(fix, src3D);
      const lzWorld = ((src3D?.lz ?? 0) * halfD) + (hit?.sweepDeflectZ || 0);

      const cov = Math.max(0.01, Math.min(1, hit?.coverage ?? 1));
      const sizeScaleW = 0.74 + 0.26 * cov;
      const penumbraAlpha = 0.66 * Math.pow(cov, 0.45);
      const umbraAlpha = 0.86 * Math.pow(cov, 1.15);

      const ox = obj.x;
      const ozWorld = obj.z * halfD;
      const objBaseY = obj.riser || 0;
      const objTopY = objBaseY + (obj.sit ? 1.32 : (obj.h || 1.64));

      const rayHx = ox - lx;
      const rayHz = ozWorld - lzWorld;
      const horizDist = Math.hypot(rayHx, rayHz);
      // Low lights (eye-level side light, practicals) throw a shadow that is metres long. Ending it a little past
      // the stage (not ~13 m away) lets its fade (#shadowSilhouetteGrad) show on the floor instead of a flat dark bar.
      // (a practical's glow ends sooner: it passes hit.maxReach so its shadows stay inside the lit circle)
      const maxReach = hit?.maxReach ?? Math.max(2.2, Math.max(halfW, halfD) * 1.1);

      const calcFloorOffset = (yHeight) => {
        if (yHeight <= 0.001) return { dx: 0, dz: 0 };
        if (ly > yHeight + 0.06) {
          const ratio = yHeight / (ly - yHeight);
          const clampedRatio = Math.min(maxReach / Math.max(0.25, horizDist), ratio);
          return { dx: rayHx * clampedRatio, dz: rayHz * clampedRatio };
        }
        const dirX = horizDist > 0.01 ? rayHx / horizDist : 0;
        const dirZ = horizDist > 0.01 ? rayHz / horizDist : -1;
        return { dx: dirX * maxReach, dz: dirZ * maxReach };
      };

      const baseOff = calcFloorOffset(objBaseY);
      const headOff = calcFloorOffset(objTopY);
      const halfWObj = (obj.w || 0.55) * 0.50 * sizeScaleW;
      const perpX = horizDist > 0.01 ? -rayHz / horizDist : 1;
      const perpZ = horizDist > 0.01 ? rayHx / horizDist : 0;

      const d0 = project3D(ox + baseOff.dx, 0, ozWorld + baseOff.dz);
      const d1 = project3D(ox + baseOff.dx + perpX * halfWObj, 0, ozWorld + baseOff.dz + perpZ * halfWObj);
      const d2 = project3D(ox + headOff.dx, 0, ozWorld + headOff.dz);

      const mat = computeAffineMatrixFrom3Points(
        { x: 0, y: 0 },
        { x: 32, y: 0 },
        { x: 0, y: -146 },
        { x: d0.screenX, y: d0.screenY },
        { x: d1.screenX, y: d1.screenY },
        { x: d2.screenX, y: d2.screenY }
      );
      if (!mat) return '';

      const sil = buildObjectUprightSilhouetteSVG(obj);
      return `
        <g opacity="${shOpacity.toFixed(2)}">
          <g transform="${mat}">
            <g fill="url(#shadowSilhouetteGrad)" opacity="${penumbraAlpha.toFixed(2)}" filter="url(#shadow-soft-penumbra)">${sil}</g>
            <g fill="url(#shadowSilhouetteGrad)" opacity="${umbraAlpha.toFixed(2)}" filter="url(#shadow-contact-umbra)">${sil}</g>
          </g>
        </g>
      `;
    }

    function computePawnLightingProfile(pawnObj, allObjs, state) {
      const isWhiteMode = (state.ambient ?? 100) >= 80;
      if (isWhiteMode || !Array.isArray(state.lights)) {
        return { mode: 'flatWhite', layers: [], headRimCircles: [], bodyRimOffsets: [], tintColor: null, tintOpacity: 0, occluded: false, totalHit: 1 };
      }

      const hits = [];
      state.lights.forEach(fix => {
        const res = evaluateFixtureHitOnObject(fix, pawnObj, allObjs, state);
        if (res.hitFactor > 0.04) hits.push({ fix, ...res });
      });

      const { halfD } = getStageHalfDims(state);
      if (state.practicalLampOn) {
        const lx = state.lampX ?? -2.2;
        const lz = state.lampZ ?? -0.15;
        const dist = Math.hypot(pawnObj.x - lx, (pawnObj.z - lz) * halfD);
        if (dist < 2.2) {
          const factor = (1 - dist / 2.2) * 0.85;
          const incDeg = Math.round((Math.atan2(lx - pawnObj.x, (lz - pawnObj.z) * halfD) * 180) / Math.PI);
          hits.push({ hitFactor: factor, coverage: factor, occluded: false, incAzimuthDeg: incDeg, color: '#fbbf24', elevation: 'low10', type: 'practical' });
        }
      }
      if (state.practicalLanternOn) {
        const lx = state.lanternX ?? (state.ax + 0.35);
        const lz = state.lanternZ ?? (state.az + 0.05);
        const dist = Math.hypot(pawnObj.x - lx, (pawnObj.z - lz) * halfD);
        if (dist < 1.9) {
          const factor = (1 - dist / 1.9) * 0.90;
          const incDeg = Math.round((Math.atan2(lx - pawnObj.x, (lz - pawnObj.z) * halfD) * 180) / Math.PI);
          hits.push({ hitFactor: factor, coverage: factor, occluded: false, incAzimuthDeg: incDeg, color: '#fde68a', elevation: 'low10', type: 'practical' });
        }
      }

      if (hits.length === 0) {
        return { mode: 'unlitDark', layers: [], headRimCircles: [], bodyRimOffsets: [], tintColor: null, tintOpacity: 0, occluded: false, totalHit: 0 };
      }

      hits.sort((a, b) => b.hitFactor - a.hitFactor);
      const totalHit = hits.reduce((acc, h) => acc + h.hitFactor, 0);
      const frontHits = hits.filter(h => Math.abs(h.incAzimuthDeg) < 130);
      const frontHitSum = frontHits.reduce((acc, h) => acc + h.hitFactor, 0);
      const backHits = hits.filter(h => Math.abs(h.incAzimuthDeg) >= 130);

      const layers = [];
      const headRimCircles = [];
      const bodyRimOffsets = [];
      const tagNames = [];

      hits.forEach((h, idx) => {
        const viewRelAz = (((h.incAzimuthDeg - (viewCam.yaw || 0) + 540) % 360) - 180);
        const elev = h.elevation;
        const col = h.color || '#fde68a';
        const opScale = idx === 0 ? 0.88 : Math.min(0.62, h.hitFactor * 0.6);

        if (h.type === 'practical') {
          headRimCircles.push({ cx: viewRelAz < 0 ? 4 : -4, cy: -128, stroke: col, width: 4.5, opacity: 0.88 });
          tagNames.push('실물조명');
        } else if (elev === 'foot_25') {
          layers.push({ grad: 'url(#pawnShadeFootUp)', opacity: opScale });
          headRimCircles.push({ cx: 0, cy: -136, stroke: col, width: 5.5, opacity: 0.92 });
          tagNames.push('풋');
        } else if (Math.abs(viewRelAz) >= 130) {
          headRimCircles.push({ cx: 0, cy: -124, stroke: col, width: 6.5, opacity: 0.96 });
          bodyRimOffsets.push({ dx: 0, dy: 5.5, stroke: col, width: 6, opacity: 0.9 });
          tagNames.push('역광림');
        } else if (elev === 'top90') {
          layers.push({ grad: 'url(#pawnShadeTopDown)', opacity: opScale });
          headRimCircles.push({ cx: 0, cy: -124.5, stroke: col, width: 5.5, opacity: 0.92 });
          bodyRimOffsets.push({ dx: 0, dy: 4.5, stroke: col, width: 5, opacity: 0.85 });
          tagNames.push('탑');
        } else if (viewRelAz <= -68 && viewRelAz >= -130) {
          layers.push({ grad: 'url(#pawnShadeLeftLit)', opacity: opScale });
          headRimCircles.push({ cx: 5.5, cy: -130, stroke: col, width: 5.5, opacity: 0.9 });
          bodyRimOffsets.push({ dx: 5, dy: 0, stroke: col, width: 5, opacity: 0.84 });
          tagNames.push('좌측광');
        } else if (viewRelAz >= 68 && viewRelAz <= 130) {
          layers.push({ grad: 'url(#pawnShadeRightLit)', opacity: opScale });
          headRimCircles.push({ cx: -5.5, cy: -130, stroke: col, width: 5.5, opacity: 0.9 });
          bodyRimOffsets.push({ dx: -5, dy: 0, stroke: col, width: 5, opacity: 0.84 });
          tagNames.push('우측광');
        } else if (viewRelAz < -18 && viewRelAz > -68) {
          layers.push({ grad: 'url(#pawnShadeDiagLeft)', opacity: opScale });
          headRimCircles.push({ cx: 4.5, cy: -126.5, stroke: col, width: 4.8, opacity: 0.85 });
          bodyRimOffsets.push({ dx: 4, dy: 2.5, stroke: col, width: 4.5, opacity: 0.78 });
          tagNames.push('좌사선');
        } else if (viewRelAz > 18 && viewRelAz < 68) {
          layers.push({ grad: 'url(#pawnShadeDiagRight)', opacity: opScale });
          headRimCircles.push({ cx: -4.5, cy: -126.5, stroke: col, width: 4.8, opacity: 0.85 });
          bodyRimOffsets.push({ dx: -4, dy: 2.5, stroke: col, width: 4.5, opacity: 0.78 });
          tagNames.push('우사선');
        } else {
          tagNames.push('정면');
        }
      });

      const primaryFront = frontHits[0] || hits[0];
      const isPureSilhouette = backHits.length > 0 && frontHitSum < 0.32;
      const anyOccluded = hits.some(h => h.occluded);
      const uniqueTags = [...new Set(tagNames)];

      return {
        mode: isPureSilhouette ? 'backSilhouette' : 'multiLit',
        layers,
        headRimCircles,
        bodyRimOffsets,
        rimColor: backHits[0]?.color || hits[0]?.color || '#fde68a',
        tintColor: primaryFront ? primaryFront.color : null,
        tintOpacity: primaryFront ? Math.min(0.42, primaryFront.hitFactor * 0.38) : 0,
        occluded: anyOccluded,
        totalHit,
        summaryTag: uniqueTags.length > 1 ? `✨ ${uniqueTags.join('+')}` : uniqueTags[0] || '수광'
      };
    }

