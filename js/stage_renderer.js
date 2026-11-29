    // ============================================================================
    // 4. 2D WOODEN PAWNS, BACKDROP PRESETS, STAGE PROPS & PRACTICAL LIGHTS
    // ============================================================================
    // ---------------------------------------------------------------------------------
    // FACE RIG v2.4 — 24 theatrical expressions carved into a wooden head
    //   · the face is fixed to the head: it turns with the body facing, never with the camera.
    //     Three compositions: 'fixed' (head sphere, front) · 'quarter' (3/4) · 'profile' (side)
    //   · only the pawn's own manual gaze setting moves the eyes
    //   · eyes are simple solid carved shapes in one ink colour: no white catchlight, no ring + pupil
    //     (nothing white is ever drawn inside an eye, so the pawn never reads as a human eyeball)
    //   · left-side parts are drawn in a "left convention" (−x = outer side) and mirrored for the
    //     right side; parts listed as eyeR / browR are explicit (unmirrored) asymmetric shapes
    // ---------------------------------------------------------------------------------
    const FACE_HEAD_TURN_ANGLE = 1.0;          // rad per unit of rig.headTurn (±0.18 → ±10°)
    const FACE_TALL_MOUTH_EMOTIONS = new Set(['joy', 'ecstatic', 'scheming', 'shock', 'angry', 'frightened']);
    const FACE_TALL_MOUTH_SY = 0.82;           // their mouths drawn at 82 % height (stay inside the chin)
    const FACE_GAZE_LIFT_PX = 4;               // up / down eye travel for a string gaze ('up' / 'down')
    const FACE_RIM_COLOR = '#f2c58e';
    const FACE_INK_COLOR = '#191716';
    const FACE_HL = { blush: '#f58ea3', tear: '#8fd3ff' };

    // Primitive constructors
    const fS = (d, w = 1) => ({ k: 's', d, w });                 // stroked path (w = weight multiplier)
    const fF = (d) => ({ k: 'f', d });                           // filled path
    const fE = (cx, cy, rx, ry) => ({ k: 'e', cx, cy, rx, ry }); // filled ellipse (carved eye)
    // Highlight constructors (layer ③)
    const hBlush = (op = 0.5) => ({ k: 'hb', op });
    const hTear = () => ({ k: 'ht' });
    const hStream = () => ({ k: 'hs' });

    const FACE_EYES = {
      dot: [fE(0, 0, 2.1, 2.5)],
      small: [fE(0, 0, 1.8, 2.2)],
      big: [fE(0, 0.3, 2.8, 3.3)],
      wide: [fE(0, 0, 2.5, 3.4)],
      pin: [fE(0, 0, 1.3, 1.5)],
      smile: [fS('M -4 1.2 Q 0 -3.6 4 1.2')],
      closed: [fS('M -4 -0.6 Q 0 2.6 4 -0.6')],
      line: [fS('M -4 0 L 4 0')],
      lid: [fS('M -4.4 -1.2 L 4.4 -1.2'), fF('M -2.6 -1.2 A 2.6 2.6 0 0 0 2.6 -1.2 Z')],
      star: [fF('M 0 -4.2 L 1.2 -1.2 L 4.2 0 L 1.2 1.2 L 0 4.2 L -1.2 1.2 L -4.2 0 L -1.2 -1.2 Z')],
      spiral: [fS('M 0 0 m -1 0 a 1 1 0 1 1 2 0 a 2 2 0 1 1 -4 0 a 3 3 0 1 1 6 0', 0.75)],
      squint: [fS('M -4.5 -1.8 L 4.2 0.2', 1.15), fF('M -1.6 0.2 L 2.6 0.9 A 2.1 2.1 0 0 1 -1.6 0.2 Z')],
      firm: [fS('M -4.4 -1.4 L 4.4 -0.4'), fE(0, 1.2, 1.9, 1.6)],
      tight: [fS('M -4.5 -0.6 Q 0 2.4 4.5 -0.6', 1.1)],
      rollUp: [fE(0.6, -1.6, 1.9, 1.9), fS('M -4.4 0.9 Q 0 2.4 4.4 0.9')],
      sneer: [fS('M -4.2 0.4 Q 0 -1.8 4.2 0.4'), fE(0, 1.5, 1.5, 1.1)],
      // asymmetric pieces (explicit, unmirrored)
      glance: [fS('M -4.6 -1 L 4.6 -1'), fF('M -4.6 -1 A 2.5 2.5 0 0 0 0.4 -1 Z')],   // both eyes glance the same way
      madBig: [fE(0, 0, 3.0, 3.4)],
      // fear / anxiety / exhaustion (solid ink only, never white)
      terror: [fE(0, 0.6, 1.6, 3.5)],                                                       // eye stretched tall
      dart: [fS('M -4.4 -2.2 Q 0 -3.6 4.4 -2.2', 0.85), fE(2.0, 0.4, 1.6, 1.9)],             // tense lid, pupil darting aside (use as eye + eyeR)
      hollow: [fS('M -4.6 -0.2 L 4.6 -0.2', 1.0), fF('M -2.4 -0.2 A 2.4 2.0 0 0 0 2.4 -0.2 Z')]   // heavy lid
    };

    const FACE_BROWS = {
      none: [],
      flat: [fS('M -5.5 0 L 5.5 0', 1.1)],
      soft: [fS('M -5 0.8 Q 0 -1.2 5 0.4', 0.9)],
      arch: [fS('M -6 1.5 Q 0 -3 6 0.5', 1.1)],
      high: [fS('M -6 -1 Q 0 -5.5 6 -1.5', 1.1)],
      angry: [fS('M -6 -2.6 L 6 2.2', 1.25)],
      firm: [fS('M -6 -1.6 L 6 1.6', 1.3)],
      furious: [fS('M -6 -3.6 L 6 3.2', 1.5)],
      worry: [fS('M -6 2 Q -1 0 6 -3.2', 1.1)],
      fear: [fS('M -6 0 Q -1 -2 6 -5', 1.1)],
      sadLow: [fS('M -6 3 L 6 -1.5', 1.1)],
      disgust: [fS('M -6 -1 L 6 1.6', 1.15)],
      // explicit right-side (unmirrored, +x = outer) asymmetric brows
      raisedR: [fS('M -6 -1.5 Q 0 -6.5 6 -2', 1.1)],
      archR: [fS('M -6 0.5 Q 0 -4 6 1.5', 1.1)],
      worryUpR: [fS('M -6 -3.8 Q 0.5 -1.4 6 1.4', 1.15)],
      // fear / anxiety / exhaustion
      fearHigh: [fS('M -6.6 1.8 Q -3.4 0.6 -0.6 -1.8 Q 2.4 -4.6 5.6 -7', 1.25)],   // steep brow climbing inward
      tense: [fS('M -6 2.2 Q -2 0.6 5.5 -2.4', 1.15)],
      drained: [fS('M -6.5 3.6 Q -1 0.8 5.5 0.4', 1.0)]
    };

    const FACE_MOUTHS = {
      neutral: [fS('M -6 0 L 6 0')],
      joy: [fF('M -7.5 -1.5 L 7.5 -1.5 Q 6.5 6.5 0 7 Q -6.5 6.5 -7.5 -1.5 Z')],
      ecstatic: [fF('M -9 -2.5 L 9 -2.5 Q 8 9 0 9.5 Q -8 9 -9 -2.5 Z')],
      smirk: [fS('M -6 1.2 Q 0 2.2 7 -3')],
      scheming: [fS('M -8.5 -2.5 Q -4 4 0 3.4 Q 5 3 8.5 -3.5'), fS('M -3 3.2 L -2.4 1.2', 0.6), fS('M 2.6 3.1 L 2.1 1.1', 0.6)],
      determined: [fS('M -6 1.5 L -3.5 0 L 3.5 0 L 6 1.5', 1.1)],
      pleading: [fS('M -4.5 1.5 Q -2.2 -0.6 0 1.2 Q 2.2 -0.6 4.5 1.5')],
      sad: [fS('M -6 3 Q 0 -2.6 6 3')],
      sobbing: [fF('M -7 4 Q 0 -5.5 7 4 Q 0 7 -7 4 Z')],
      anxious: [fS('M -4.8 0.8 Q -3.4 -0.8 -2 0.6 Q -0.6 2 0.8 0.4 Q 2.2 -1 3.6 0.6', 1.0)],   // bitten, wobbling lip
      frightened: [fF('M -3.4 0 Q -4.8 5 -3 9.6 Q 0 12.2 3 9.6 Q 4.8 5 3.4 0 Q 0 -1.8 -3.4 0 Z')],   // long silent scream
      flushed: [fS('M -3.5 0.5 Q -1.75 -1 0 0.5 Q 1.75 2 3.5 0.5', 0.9)],
      doubt: [fS('M -6 1.2 L 3 1.2 Q 6 1 7.5 -1.8')],
      arrogant: [fS('M -6 0.5 Q 1 2 6.5 -1.2')],
      angry: [fS('M -7 3.2 Q 0 -2.2 7 3.2', 1.15)],
      furious: [fF('M -7.5 -2 Q 0 -4 7.5 -2 L 6 5.5 Q 0 7 -6 5.5 Z')],
      shock: [fE(0, 1.5, 3.8, 5.4)],
      dazed: [fS('M -5.5 1 Q -2.8 -2 0 1 Q 2.8 4 5.5 1')],
      madness: [fS('M -9 -2 Q -4.5 6.5 0 2 Q 4.5 7.5 9.5 -3.5', 1.1), fS('M -4.5 3.4 L -4 0.8', 0.6), fS('M 0 2 L 0 -0.2', 0.6), fS('M 4.5 4.2 L 4.2 1.6', 0.6)],
      cold: [fS('M -6 0.2 L 6 1.6', 0.9)],
      disgust: [fS('M -7 2.2 Q -4.5 -1 -1.5 1.6 Q 1.5 4.2 4.5 0.8 Q 6 0 7.5 1.6')],
      exhausted: [fF('M -3.2 1.2 Q 0 0.2 3.2 1.2 Q 2.6 4.8 0 5 Q -2.6 4.8 -3.2 1.2 Z')],   // slack, hanging-open jaw
      silent: [fS('M -7.5 0 L 7.5 0'), fS('M -5 -2.2 L -5 2.2 M -2 -2.2 L -2 2.2 M 1 -2.2 L 1 2.2 M 4 -2.2 L 4 2.2', 0.6)],
      despair: [fS('M -6.5 4 Q 0 -1.8 6.5 4'), fS('M -2.5 7 L 2.5 7', 0.55)]
    };

    // brow / eye / (eyeR, browR = explicit asymmetric right side) / mouth / highlights
    const FACE_EXPRESSIONS = {
      neutral: { brow: 'none', eye: 'dot', mouth: 'neutral' },
      joy: { brow: 'soft', eye: 'smile', mouth: 'joy', hlEye: [hBlush(0.32)] },
      ecstatic: { brow: 'high', eye: 'star', mouth: 'ecstatic', hlEye: [hBlush(0.45)] },
      smirk: { brow: 'flat', browR: 'archR', eye: 'lid', mouth: 'smirk' },
      scheming: { brow: 'angry', eye: 'lid', mouth: 'scheming' },
      determined: { brow: 'firm', eye: 'firm', mouth: 'determined' },
      pleading: { brow: 'worry', eye: 'big', mouth: 'pleading', hlEye: [hTear(), hBlush(0.3)] },
      sad: { brow: 'worry', eye: 'dot', mouth: 'sad', hlEyeR: [hTear()] },
      sobbing: { brow: 'sadLow', eye: 'tight', mouth: 'sobbing', hlEye: [hStream()] },
      anxious: { brow: 'tense', browR: 'worryUpR', eye: 'dart', eyeR: 'dart', mouth: 'anxious' },
      frightened: { brow: 'fearHigh', eye: 'terror', mouth: 'frightened' },
      flushed: { brow: 'high', eye: 'wide', mouth: 'flushed', hlEye: [hBlush(0.7)] },
      doubt: { brow: 'flat', browR: 'raisedR', eye: 'line', eyeR: 'dot', mouth: 'doubt' },
      arrogant: { brow: 'arch', eye: 'rollUp', mouth: 'arrogant' },
      angry: { brow: 'angry', eye: 'dot', mouth: 'angry' },
      furious: { brow: 'furious', eye: 'squint', mouth: 'furious' },
      shock: { brow: 'high', eye: 'wide', mouth: 'shock' },
      dazed: { brow: 'soft', eye: 'spiral', mouth: 'dazed' },
      madness: { brow: 'angry', browR: 'raisedR', eye: 'madBig', eyeR: 'pin', mouth: 'madness' },
      cold: { brow: 'flat', eye: 'glance', eyeR: 'glance', mouth: 'cold' },
      disgust: { brow: 'disgust', eye: 'sneer', mouth: 'disgust' },
      exhausted: { brow: 'drained', eye: 'hollow', mouth: 'exhausted' },
      silent: { brow: 'flat', eye: 'dot', mouth: 'silent' },
      despair: { brow: 'sadLow', eye: 'closed', mouth: 'despair' }
    };

    function renderFacePrim(p, col, sw, eyeMul) {
      if (p.k === 's') return `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${(sw * (p.w || 1)).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" />`;
      if (p.k === 'f') return `<path d="${p.d}" fill="${col}" stroke="${col}" stroke-width="${(sw * 0.35).toFixed(2)}" stroke-linejoin="round" />`;
      if (p.k === 'e') return `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${(p.rx * eyeMul).toFixed(2)}" ry="${(p.ry * eyeMul).toFixed(2)}" fill="${col}" />`;
      return '';
    }

    function renderFaceHighlight(h, eyeMul) {
      if (h.k === 'hb') return `<ellipse cx="-1.5" cy="6.2" rx="4.6" ry="2.1" fill="${FACE_HL.blush}" opacity="${h.op}" />`;
      if (h.k === 'ht') return `<path d="M -3.2 3.4 Q -5 7 -3.2 8.4 Q -1.4 7 -3.2 3.4 Z" fill="${FACE_HL.tear}" opacity="0.92" />`;
      if (h.k === 'hs') return `<path d="M -2.2 2.6 Q -3.6 8 -2.4 15" fill="none" stroke="${FACE_HL.tear}" stroke-width="1.9" stroke-linecap="round" opacity="0.9" />`;
      if (h.k === 'raw') return h.svg;
      return '';
    }

    // Main face builder. opts.faceMode picks the composition: 'fixed' (default, head-fixed front
    // sphere) · 'quarter' (3/4 view) · 'profile' (side).
    //   opts.layered      → ① screen rim + ② multiply ink + ③ highlights (custom wooden pawns)
    //   opts.maskAttr     → mask="url(#…)" applied to every layer (layer user space = image space)
    //   opts.innerTransform → face anchor transform applied inside each (masked) layer
    function buildPawnFaceRigSVG(opts) {
      const { emotion, gaze, isFlatMode = false, inkColor = FACE_INK_COLOR, layered = false, highlights = true, maskAttr = '', innerTransform = '' } = opts;
      if (gaze === 'back') return '';
      const rig = normalizePawnRig(opts.rig || PAWN_RIG_DEFAULTS);
      const def = isFlatMode ? { brow: 'none', eye: 'dot', mouth: null } : (FACE_EXPRESSIONS[normalizeEmotionKey(emotion)] || FACE_EXPRESSIONS.neutral);
      const bold = rig.faceStyle === 'woodcut';
      const sw = rig.strokeWeight * (bold ? 1.45 : 1);
      // Monoline carved eye radius = sw × 1.08 (base dot ry 2.5) so a neutral face never reads as pin-pricks
      const eyeMul = bold ? 1.15 : Math.max(0.9, Math.min(1.5, (sw * 1.08) / 2.5));
      // gazeScaleX / gazeScaleY: share of the normal eye travel for a string gaze
      const gazeScaleX = opts.gazeScaleX ?? 1;
      const gazeScaleY = opts.gazeScaleY ?? 1;
      // opts.gazeVec { x, y } (manual fixed gaze, px): replaces the string gaze + scales entirely
      const gazeVec = opts.gazeVec || null;
      const g = gazeVec ? gazeVec.x / MANUAL_GAZE_X_PX : gaze === 'left' ? -1 : gaze === 'right' ? 1 : 0;
      const gy = gazeVec ? gazeVec.y : (gaze === 'up' ? -FACE_GAZE_LIFT_PX : gaze === 'down' ? FACE_GAZE_LIFT_PX : 0) * gazeScaleY;
      // Wide-open mouths are drawn at 82 % height so they never spill past the chin
      const mouthSy = FACE_TALL_MOUTH_EMOTIONS.has(normalizeEmotionKey(emotion)) ? FACE_TALL_MOUTH_SY : 1;
      const tameMouth = (f) => { if (f && mouthSy !== 1) f.t += ` scale(1, ${mouthSy})`; };

      const eyeY = -2;
      const browY = -11;
      const mouthY = eyeY + 13 * rig.mouthGap;
      const feats = [];

      const faceMode = opts.faceMode || 'fixed';
      if (faceMode === 'painted') {
        buildPaintedHeadFeatures(feats, def, rig, { alphaDeg: opts.alphaDeg || 0, gazeVec, gy, eyeY, browY, mouthY, tameMouth });
      } else if (faceMode === 'quarter') {
        buildQuarterViewFeatures(feats, def, rig, { quarterDir: opts.quarterDir >= 0 ? 1 : -1, gazeVec, eyeY, browY, mouthY, tameMouth });
      } else if (faceMode === 'profile') {
        buildProfileEmotionLayers(feats, normalizeEmotionKey(emotion), opts.profileDir >= 0 ? 1 : -1, {
          def, rig, isFlatMode, eyeY, browY, gy, sw, eyeMul,
          delta: opts.profileDelta || 0,
          offsetX: opts.profileOffsetX || 0,
          gazeDx: gazeVec ? gazeVec.x : 0,
          tameMouth
        });
      } else {
        buildFixedSphereFeatures(feats, def, rig, { ...opts, g, gy, eyeY, browY, mouthY, gazeScaleX, tameMouth });
      }
      // Profiles keep the ink at ≥ 90 % so the single eye / side mouth stay legible.
      const layerRig = faceMode === 'profile' ? { ...rig, woodInkBlend: Math.max(PROFILE_INK_MIN, rig.woodInkBlend) } : rig;
      return assembleFaceLayers(feats, { ...opts, rig: layerRig, sw, eyeMul, highlights, inkColor, layered, maskAttr, faceTransform: innerTransform });
    }

    // Shared 3-layer composition: ① screen carved rim ② multiply ink ③ highlights (or one flat layer)
    function assembleFaceLayers(feats, o) {
      const { rig, sw, eyeMul, highlights, inkColor, layered, maskAttr = '', faceTransform = '' } = o;
      const geom = (col) => feats.map(f => f.prims.length ? `<g transform="${f.t}">${f.prims.map(p => renderFacePrim(p, col, sw, eyeMul)).join('')}</g>` : '').join('');
      const hlHTML = highlights ? feats.map(f => f.hl.length ? `<g transform="${f.t}">${f.hl.map(h => renderFaceHighlight(h, eyeMul)).join('')}</g>` : '').join('') : '';
      const wrapIn = (inner) => faceTransform ? `<g transform="${faceTransform}">${inner}</g>` : inner;
      if (!layered) {
        return `<g ${maskAttr} pointer-events="none">${wrapIn(geom(inkColor) + hlHTML)}</g>`;
      }
      const rimOp = Math.max(0, Math.min(1, rig.carveRim * 0.78));
      return `
        ${rimOp > 0.01 ? `<g ${maskAttr} pointer-events="none" opacity="${rimOp.toFixed(3)}" style="mix-blend-mode: screen;">${wrapIn(`<g transform="translate(0, 1.15)">${geom(FACE_RIM_COLOR)}</g>`)}</g>` : ''}
        <g ${maskAttr} pointer-events="none" opacity="${rig.woodInkBlend.toFixed(3)}" style="mix-blend-mode: multiply;">${wrapIn(geom(inkColor))}</g>
        ${hlHTML ? `<g ${maskAttr} pointer-events="none">${wrapIn(hlHTML)}</g>` : ''}
      `;
    }

    // ---------------------------------------------------------------------------------
    // [A] HEAD-FIXED SPHERE PROJECTION — the face is carved into the head and turns with the body.
    //     Eyes sit at longitude ∓26°, the mouth at 0°; the whole face is rotated by alphaDeg
    //     (from bodyFacing vs. camera). x = R·sin φ, scaleX = max(0.22, cos φ), yArc = −2.2·(1 − cos φ);
    //     an eye or brow whose longitude reaches ±82° has turned behind the head and is culled.
    // ---------------------------------------------------------------------------------
    const FIXED_SPHERE_R = 24;
    const FIXED_EYE_LONGITUDE = 26;
    const FIXED_CULL_LONGITUDE = 82;
    const FIXED_GLANCE_PX = 6.2;          // full acting glance; scaled by gazeScaleX (35 % on custom pawns)

    function buildFixedSphereFeatures(feats, def, rig, o) {
      const R = o.sphereR || FIXED_SPHERE_R;
      const turnDeg = (rig.headTurn || 0) * FACE_HEAD_TURN_ANGLE * (180 / Math.PI);
      const alpha = (o.alphaDeg || 0) + turnDeg;
      const recentre = R * Math.sin((turnDeg * Math.PI) / 180);       // headTurn keeps the face on its anchor
      const eyeUnit = (11 * rig.eyeSpread) / Math.sin((FIXED_EYE_LONGITUDE * Math.PI) / 180);
      const glanceDx = o.gazeVec ? o.gazeVec.x : o.g * FIXED_GLANCE_PX * (o.gazeScaleX ?? 1);

      const place = (phi0Deg, ay, prims, hl, mirror, kind) => {
        if ((!prims || !prims.length) && (!hl || !hl.length)) return;
        const aDeg = phi0Deg + alpha;
        if (kind !== 'mouth' && Math.abs(aDeg) >= FIXED_CULL_LONGITUDE) return;    // back-face culling
        const phi = (aDeg * Math.PI) / 180;
        const base = kind === 'mouth' ? R * Math.sin(phi) : eyeUnit * Math.sin(phi);
        const x = base - recentre + (kind === 'eye' ? glanceDx : kind === 'brow' ? glanceDx * 0.4 : 0);
        const sx = Math.max(0.22, Math.cos(phi));
        const y = ay + (kind === 'eye' ? o.gy : 0) - 2.2 * (1 - Math.cos(phi));
        feats.push({ t: `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${((mirror ? -1 : 1) * sx).toFixed(3)}, 1)`, prims: prims || [], hl: hl || [] });
        if (kind === 'mouth' && o.tameMouth) o.tameMouth(feats[feats.length - 1]);
      };

      const browL = FACE_BROWS[def.brow] || [];
      const browR = def.browR ? FACE_BROWS[def.browR] : browL;
      place(-FIXED_EYE_LONGITUDE, o.browY, browL, [], false, 'brow');
      place(FIXED_EYE_LONGITUDE, o.browY, browR, def.hlBrowR || [], !def.browR, 'brow');
      const eyeL = FACE_EYES[def.eye] || FACE_EYES.dot;
      const eyeR = def.eyeR ? FACE_EYES[def.eyeR] : eyeL;
      place(-FIXED_EYE_LONGITUDE, o.eyeY, eyeL, (def.hlEye || []), false, 'eye');
      place(FIXED_EYE_LONGITUDE, o.eyeY, eyeR, [...(def.hlEye || []), ...(def.hlEyeR || [])], !def.eyeR, 'eye');
      if (def.mouth) place(0, o.mouthY, FACE_MOUTHS[def.mouth] || FACE_MOUTHS.neutral, def.hlMouth || [], false, 'mouth');
    }

    // ---------------------------------------------------------------------------------
    // [P] PAINTED-ON-HEAD FACE (v2 prototype) — the FRONT expression is painted once on a wooden
    //     head (a vertical cylinder) and the head is turned by alphaDeg (bodyFacing vs. camera).
    //     Every path point / ellipse of the front face is re-projected: a point at front x sits at
    //     longitude asin(x / R); turned, it lands at R·sin(longitude + alpha). The geometry itself is
    //     rewritten (no transform squash), so line weight never thins. Parts turned past
    //     PAINTED_CULL_DEG are hidden behind the head; points past 90° are pinned to the rim.
    //     alpha 0 = the exact front face · ±45 = 3/4 · ±90 = side (one eye + half mouth on the rim).
    // ---------------------------------------------------------------------------------
    const PAINTED_FACE_PROTO = true;         // v2 prototype switch: false = v1 front / 3/4 / profile layouts
    const PAINTED_EYE_LONGITUDE = 26;        // eyes sit ±26° around the head (same as the front sphere)
    const PAINTED_CULL_DEG = 84;             // a feature whose centre turns past this is behind the head

    function makePaintedWarp(X0, R, alphaRad, mirror) {
      const lon = (x) => Math.asin(Math.max(-0.999, Math.min(0.999, (X0 + x) / R)));
      const lim = Math.PI / 2;
      const turned = (x) => Math.max(-lim, Math.min(lim, lon(x) + alphaRad));
      const base = R * Math.sin(turned(0));
      const m = mirror ? -1 : 1;
      return {
        pt: (x, y) => [R * Math.sin(turned(m * x)) - base, y],
        ratio: (x) => Math.max(0.05, Math.cos(turned(m * x)) / Math.max(0.2, Math.cos(lon(m * x)))),
        mirror, sy: 1,
        centreX: base,
        centreLonDeg: ((lon(0) + alphaRad) * 180) / Math.PI
      };
    }

    const PATH_ARGC = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    // Rewrites an SVG path (absolute / relative M L H V C S Q T A Z) through a warp { pt, ratio, mirror, sy }
    function warpFacePathD(d, W) {
      const tok = String(d).match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
      const out = [];
      let i = 0, cmd = null, cx = 0, cy = 0, sx0 = 0, sy0 = 0;
      const num = () => parseFloat(tok[i++]);
      const P = (x, y) => { const [a, b] = W.pt(x, y); return `${a.toFixed(2)} ${b.toFixed(2)}`; };
      while (i < tok.length) {
        if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
        if (!cmd) break;
        const U = cmd.toUpperCase();
        const rel = cmd !== U;
        if (U === 'Z') { out.push('Z'); cx = sx0; cy = sy0; cmd = null; continue; }
        if (i + PATH_ARGC[U] > tok.length) break;
        const ox = rel ? cx : 0, oy = rel ? cy : 0;
        if (U === 'M' || U === 'L' || U === 'T') {
          const x = num() + ox, y = num() + oy;
          out.push(`${U} ${P(x, y)}`);
          cx = x; cy = y;
          if (U === 'M') { sx0 = x; sy0 = y; cmd = rel ? 'l' : 'L'; }
        } else if (U === 'H') {
          const x = num() + ox; out.push(`L ${P(x, cy)}`); cx = x;
        } else if (U === 'V') {
          const y = num() + oy; out.push(`L ${P(cx, y)}`); cy = y;
        } else if (U === 'C' || U === 'S' || U === 'Q') {
          const n = PATH_ARGC[U] / 2, pts = [];
          for (let j = 0; j < n; j++) pts.push([num() + ox, num() + oy]);
          out.push(`${U} ${pts.map(([x, y]) => P(x, y)).join(' ')}`);
          [cx, cy] = pts[n - 1];
        } else if (U === 'A') {
          const rx = num(), ry = num(), rot = num(), large = num(), sweep = num();
          const x = num() + ox, y = num() + oy;
          const r = W.ratio((cx + x) / 2);
          out.push(`A ${(rx * r).toFixed(2)} ${(ry * W.sy).toFixed(2)} ${W.mirror ? -rot : rot} ${large} ${W.mirror ? 1 - sweep : sweep} ${P(x, y)}`);
          cx = x; cy = y;
        }
      }
      return out.join(' ');
    }

    function warpFacePrims(prims, W) {
      return (prims || []).map(p => {
        if (p.k === 'e') {
          const [x, y] = W.pt(p.cx, p.cy);
          return { ...p, cx: +x.toFixed(2), cy: +y.toFixed(2), rx: p.rx * W.ratio(p.cx), ry: p.ry * W.sy };
        }
        if (p.k === 's' || p.k === 'f') return { ...p, d: warpFacePathD(p.d, W) };
        return p;
      });
    }

    function buildPaintedHeadFeatures(feats, def, rig, o) {
      const alpha = (Math.max(-180, Math.min(180, o.alphaDeg || 0)) * Math.PI) / 180;
      const halfEye = 11 * rig.eyeSpread;
      const R = halfEye / Math.sin((PAINTED_EYE_LONGITUDE * Math.PI) / 180);   // head radius tied to eye spread
      const ex = o.gazeVec ? o.gazeVec.x : 0;
      const ey = o.gy || 0;

      // One painted feature: geometry re-projected on the turned head, highlights ride along
      const put = (X0, y, shiftX, mirror, prims, hl) => {
        const hasP = prims && prims.length, hasH = hl && hl.length;
        if (!hasP && !hasH) return [];
        const W = makePaintedWarp(X0, R, alpha, mirror);
        if (Math.abs(W.centreLonDeg) > PAINTED_CULL_DEG) return [];          // turned behind the head
        const x = W.centreX + shiftX;
        const added = [];
        if (hasP) {
          feats.push({ t: `translate(${x.toFixed(2)}, ${y.toFixed(2)})`, prims: warpFacePrims(prims, W), hl: [] });
          added.push(feats[feats.length - 1]);
        }
        if (hasH) {
          feats.push({ t: `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${((mirror ? -1 : 1) * W.ratio(0)).toFixed(3)}, 1)`, prims: [], hl });
          added.push(feats[feats.length - 1]);
        }
        return added;
      };

      const browL = FACE_BROWS[def.brow] || [];
      const browR = def.browR ? FACE_BROWS[def.browR] : browL;
      put(-halfEye, o.browY, ex * 0.4, false, browL, []);
      put(halfEye, o.browY, ex * 0.4, !def.browR, browR, def.hlBrowR || []);

      const eyeL = FACE_EYES[def.eye] || FACE_EYES.dot;
      const eyeR = def.eyeR ? FACE_EYES[def.eyeR] : eyeL;
      put(-halfEye, o.eyeY + ey, ex, false, eyeL, (def.hlEye || []));
      put(halfEye, o.eyeY + ey, ex, !def.eyeR, eyeR, [...(def.hlEye || []), ...(def.hlEyeR || [])]);

      if (def.mouth) {
        const mf = put(0, o.mouthY, 0, false, FACE_MOUTHS[def.mouth] || FACE_MOUTHS.neutral, def.hlMouth || []);
        if (o.tameMouth) mf.forEach(f => o.tameMouth(f));
      }
    }

    // ---------------------------------------------------------------------------------
    // [A2] EXPLICIT 3/4 VIEW — the head is turned 45° toward quarterDir (+1 = screen right).
    //      True 45° sphere projection, mirrored exactly between frontLeft / frontRight
    //      (the anchor itself sits at front X ± 13; halfEye34 = halfEye · 0.82):
    //        near eye  x = −dir·halfEye34·0.86, scaleX 0.86 (toward the head centre)
    //        far eye   x = +dir·halfEye34·0.56, scaleX 0.46 (squeezed on the turned-away side)
    //        mouth     x = +dir·2.2,            scaleX 0.66 (advanced along the nose line)
    //      Every height (brow / eye / mouth) is identical to the front face: no skew, arc or tilt.
    //      Only the manual gaze vector moves the eyes; the camera is never consulted.
    // ---------------------------------------------------------------------------------
    const QUARTER_HALF_EYE = 0.82;
    const QUARTER_NEAR_EYE_X = QUARTER_HALF_EYE * 0.86, QUARTER_NEAR_EYE_SX = 0.86;
    const QUARTER_FAR_EYE_X = QUARTER_HALF_EYE * 0.56, QUARTER_FAR_EYE_SX = 0.46;
    const QUARTER_MOUTH_X = 2.2, QUARTER_MOUTH_SX = 0.66;
    // Same small arc the front (head-fixed sphere) gives its eyes at ±26°, so heights match to the pixel
    const FRONT_EYE_ARC_Y = -2.2 * (1 - Math.cos((26 * Math.PI) / 180));
    // The front draws its eyes / brows at cos 26° width; 3/4 widths are relative to that (front = 1.00)
    const FRONT_EYE_SX = Math.cos((26 * Math.PI) / 180);

    function buildQuarterViewFeatures(feats, def, rig, o) {
      const dir = o.quarterDir;
      const halfEye = 11 * rig.eyeSpread;
      const ex = o.gazeVec ? o.gazeVec.x : 0;
      const ey = o.gazeVec ? o.gazeVec.y : 0;
      // screen-left feature is the near one when turned right (dir +1), the far one when turned left
      const leftK = dir > 0 ? QUARTER_NEAR_EYE_X : QUARTER_FAR_EYE_X;
      const leftS = (dir > 0 ? QUARTER_NEAR_EYE_SX : QUARTER_FAR_EYE_SX) * FRONT_EYE_SX;
      const rightK = dir > 0 ? QUARTER_FAR_EYE_X : QUARTER_NEAR_EYE_X;
      const rightS = (dir > 0 ? QUARTER_FAR_EYE_SX : QUARTER_NEAR_EYE_SX) * FRONT_EYE_SX;
      const put = (x, y, sx, mirror, prims, hl) => {
        if ((!prims || !prims.length) && (!hl || !hl.length)) return false;
        feats.push({ t: `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${((mirror ? -1 : 1) * sx).toFixed(3)}, 1)`, prims: prims || [], hl: hl || [] });
        return true;
      };

      const browL = FACE_BROWS[def.brow] || [];
      const browR = def.browR ? FACE_BROWS[def.browR] : browL;
      put(-halfEye * leftK + ex * 0.4, o.browY + FRONT_EYE_ARC_Y, leftS, false, browL, []);
      put(halfEye * rightK + ex * 0.4, o.browY + FRONT_EYE_ARC_Y, rightS, !def.browR, browR, def.hlBrowR || []);

      const eyeL = FACE_EYES[def.eye] || FACE_EYES.dot;
      const eyeR = def.eyeR ? FACE_EYES[def.eyeR] : eyeL;
      put(-halfEye * leftK + ex, o.eyeY + ey + FRONT_EYE_ARC_Y, leftS, false, eyeL, (def.hlEye || []));
      put(halfEye * rightK + ex, o.eyeY + ey + FRONT_EYE_ARC_Y, rightS, !def.eyeR, eyeR, [...(def.hlEye || []), ...(def.hlEyeR || [])]);

      if (def.mouth && put(dir * QUARTER_MOUTH_X, o.mouthY, QUARTER_MOUTH_SX, false, FACE_MOUTHS[def.mouth] || FACE_MOUTHS.neutral, def.hlMouth || [])) {
        if (o.tameMouth) o.tameMouth(feats[feats.length - 1]);
      }
    }

    // ---------------------------------------------------------------------------------
    // [B] TRUE SIDE-PROFILE EXPRESSIONS — one eye, one brow and a profile mouth that opens toward
    //     the side the pawn faces. Shapes are drawn facing right (+x = nose side) and mirrored by dir.
    // ---------------------------------------------------------------------------------
    const PROFILE_MOUTHS = {
      neutral: [fS('M -2 0 L 4 0')],
      silent: [fS('M -2 0 L 4 0'), fS('M 1 -2.2 L 1 2.2', 0.6)],
      determined: [fS('M -2 0.6 L 3 0 L 4.4 0.9', 1.1)],
      arrogant: [fS('M -2 0.6 Q 1.5 1.2 4.5 -0.9')],
      doubt: [fS('M -2 0.8 L 2.6 0.8 Q 4.2 0.6 4.8 -1')],
      cold: [fS('M -2 0 L 4.4 0.9', 0.9)],
      joy: [fS('M 4.5 -0.2 Q 1.6 3.4 -1.8 -1.6')],
      ecstatic: [fF('M 4.8 -1.2 L -1.6 -1.8 Q 0.8 5.4 4.8 3 Z')],
      smirk: [fS('M 4.2 0.6 Q 1.2 1.4 -1.6 -1.8')],
      scheming: [fF('M 4.6 -0.4 L -1.8 -2 Q 1 3.4 4.6 1.6 Z')],
      sad: [fS('M 4.4 0.4 Q 1.4 -2.2 -1.8 2')],
      pleading: [fS('M 4.2 0.2 Q 2.6 -1.2 1.2 0.4 Q -0.2 1.8 -1.6 0.6', 0.95)],
      despair: [fS('M 4.4 0 Q 1.2 -2.6 -2 2.6'), fS('M 0 4.6 L 2.5 4.6', 0.55)],
      disgust: [fS('M 4.6 1.2 Q 3 -1 1.4 1 Q -0.2 2.8 -1.8 0.4')],
      angry: [fF('M -1.4 0.4 L 4.8 -1.8 Q 5.6 0.6 4.8 2.8 Z')],
      furious: [fF('M -1.8 0.2 L 5.4 -2.6 Q 6.4 0.6 5.4 3.8 Z')],
      madness: [fS('M 5.4 -1.8 Q 1 4.2 -3 -2.4', 1.1), fS('M 2.4 1.4 L 2.6 -0.4', 0.55), fS('M 0 1.2 L 0.1 -0.6', 0.55)],
      shock: [fE(2.4, 1.2, 2.2, 3.6)],
      frightened: [fE(2.4, 2.6, 1.9, 4.4)],
      sobbing: [fF('M 4.8 -2.6 Q -0.6 0.8 4.8 4.4 Z')],
      exhausted: [fS('M 4.4 -1.4 Q 1 0.6 4.4 2.8', 0.9)],
      flushed: [fS('M 4 0.2 Q 2.8 -0.8 1.6 0.4 Q 0.6 1.4 -0.4 0.4', 0.85)],
      anxious: [fS('M 4.6 0 Q 3.6 -1.4 2.6 0 Q 1.6 1.4 0.6 0 Q -0.4 -1.4 -1.4 0', 0.9)],
      dazed: [fS('M 4.2 -0.4 Q 2.4 2.6 0.6 0.2 Q -0.6 -1.2 -1.6 0.6')]
    };

    // Raw highlight snippet (profile cheek / temple effects)
    const hRaw = (svg) => ({ k: 'raw', svg });
    const PROFILE_FX = {
      tear: hRaw(`<path d="M -1.8 3.2 Q -3.4 6.6 -1.8 8 Q -0.2 6.6 -1.8 3.2 Z" fill="#8fd3ff" opacity="0.92" />`),
      stream: hRaw(`<path d="M -1 2.4 Q -2.6 8 -1.6 15" fill="none" stroke="#8fd3ff" stroke-width="1.9" stroke-linecap="round" opacity="0.9" />`),
      blush: (op) => hRaw(`<ellipse cx="-3" cy="6.2" rx="3.6" ry="1.9" fill="#f58ea3" opacity="${op}" />`),
      vein: hRaw(`<g fill="none" stroke="#e11d48" stroke-width="1.1" stroke-linecap="round" opacity="0.9"><path d="M -2.6 -2.6 Q -1 -1 -2.6 0.6" /><path d="M 0.6 -2.6 Q -1 -1 0.6 0.6" /><path d="M -2.6 -2.6 Q -1 -4.2 0.6 -2.6" /><path d="M -2.6 0.6 Q -1 2.2 0.6 0.6" /></g>`),
    };
    const PROFILE_EYE_FX = { sad: ['tear'], pleading: ['tear', ['blush', 0.3]], sobbing: ['stream'], flushed: [['blush', 0.7]], joy: [['blush', 0.32]], ecstatic: [['blush', 0.45]] };
    const PROFILE_TEMPLE_FX = { furious: ['vein'], angry: ['vein'] };
    const PROFILE_MOUTH_FX = {};
    const fxList = (names) => (names || []).map(n => Array.isArray(n) ? PROFILE_FX[n[0]](n[1]) : PROFILE_FX[n]);

    // Profile layout (face-anchor units): eye (0, −2.5) · brow y −7.2 · mouth (dir·3.8, 9.0·mouthGap)
    const PROFILE_EYE_Y = -2.5;
    const PROFILE_BROW_Y = -7.2;
    const PROFILE_EYE_SCALE = 0.86;
    const PROFILE_MOUTH_X = 3.8;
    const PROFILE_MOUTH_Y = 9.0;
    const PROFILE_MOUTH_LEN = 4.8;          // profile mouth shapes span x −2…4.5 → scaled to 4.8 px
    const PROFILE_DELTA_GAIN = 0.08;        // 45°–135° slide along the sphere (kept small: never off the head)
    const PROFILE_INK_MIN = 0.90;
    // Round "carved dot" eyes read as a vertical wooden oval in profile (rx = sw·0.82, ry = sw·1.12)
    const PROFILE_OVAL_EYES = { dot: 1, small: 0.9, big: 1.15, wide: 1.25 };
    // Neutral-ish faces need no side brow; these get a soft arc instead of nothing
    const PROFILE_SOFT_BROW = new Set(['neutral', 'silent', 'joy', 'cold']);

    function buildProfileEmotionLayers(feats, emotion, dir, p) {
      const { def, rig, isFlatMode, gy, sw, eyeMul } = p;
      const shiftX = Math.max(-45, Math.min(45, p.delta)) * PROFILE_DELTA_GAIN + dir * (p.offsetX || 0) + (p.gazeDx || 0);
      const eyeX = shiftX;
      const eyeTf = `translate(${eyeX.toFixed(2)}, ${(PROFILE_EYE_Y + gy).toFixed(2)})`;

      // Visible eye: carved vertical oval for the round eyes, the emotion's own shape otherwise
      const eyeKey = isFlatMode ? 'dot' : (def.eye || 'dot');
      const ovalMul = PROFILE_OVAL_EYES[eyeKey];
      const eyePrims = ovalMul
        ? [fE(0, 0, (sw * 0.82 * ovalMul) / eyeMul, (sw * 1.12 * ovalMul) / eyeMul)]
        : (FACE_EYES[eyeKey] || FACE_EYES.dot);
      feats.push({ t: `${eyeTf} scale(${(dir * PROFILE_EYE_SCALE).toFixed(2)}, 1)`, prims: eyePrims, hl: [] });
      if (isFlatMode) return;

      // One side brow above the eye (soft arc for neutral faces, the emotion's angle otherwise)
      const brow = def.brow === 'none' || PROFILE_SOFT_BROW.has(emotion) ? FACE_BROWS.soft : (FACE_BROWS[def.brow] || []);
      if (brow.length) feats.push({ t: `translate(${eyeX.toFixed(2)}, ${(PROFILE_BROW_Y + gy * 0.65).toFixed(2)}) scale(${(dir * PROFILE_EYE_SCALE).toFixed(2)}, 1)`, prims: brow, hl: [] });

      // Cheek effects (tears / blush) behind and below the visible eye; temple effects further back
      const eyeFx = fxList(PROFILE_EYE_FX[emotion]);
      if (eyeFx.length) feats.push({ t: `${eyeTf} scale(${dir}, 1)`, prims: [], hl: eyeFx });
      const templeFx = fxList(PROFILE_TEMPLE_FX[emotion]);
      if (templeFx.length) feats.push({ t: `translate(${(shiftX - dir * 6).toFixed(2)}, -6.5) scale(${dir}, 1)`, prims: [], hl: templeFx });

      // Profile mouth, advanced toward the front rim: a short 4.8 px stroke from the rim inward
      const mouth = PROFILE_MOUTHS[emotion] || PROFILE_MOUTHS.neutral;
      const mScale = PROFILE_MOUTH_LEN / 6.5;
      feats.push({ t: `translate(${(dir * PROFILE_MOUTH_X + shiftX).toFixed(2)}, ${(PROFILE_MOUTH_Y * rig.mouthGap).toFixed(2)}) scale(${(dir * mScale).toFixed(3)}, 1)`, prims: mouth, hl: fxList(PROFILE_MOUTH_FX[emotion]) });
      if (p.tameMouth) p.tameMouth(feats[feats.length - 1]);
    }

    // Vector (default) wooden pawn keeps its own proportions; style follows the pawn's rig
    function getVectorPawnFaceRig(rig) {
      return { ...PAWN_RIG_DEFAULTS, faceStyle: rig?.faceStyle || 'monoline', eyeSpread: 1.0, mouthGap: 1.0, strokeWeight: 3.3, sphereWrap: 0.35 };
    }

    // Main pawns + extra pawns as optics scene objects (lighting, occlusion, shadows)
    function getAllSceneObjectsWithExtras(s) {
      const objs = getAllStageSceneObjects(s);
      (s.extraPawns || []).forEach(p => {
        objs.push({ id: p.id, kind: 'pawn', label: p.name, x: p.x, z: p.z, w: 0.55, h: 1.64, riser: p.riser || 0, sit: !!p.sit });
      });
      return objs;
    }

    function getPawnLookForItem(state, item) {
      if (item.extraRef) {
        const p = item.extraRef;
        return { assetId: p.assetId, bgRemove: p.bgRemove, overlayFace: p.overlayFace, faceX: p.faceX, faceY: p.faceY, faceScale: p.faceScale, hairMask: p.hairMask, imgFlip: p.imgFlip, imgScale: p.imgScale, bodyFacing: p.bodyFacing ?? 0, showSideFace: p.showSideFace !== false, rig: normalizePawnRig(p) };
      }
      const k = item.pawnKey;
      return {
        assetId: state[`${k}AssetId`], bgRemove: state[`${k}BgRemove`], overlayFace: state[`${k}OverlayFace`],
        faceX: state[`${k}FaceX`], faceY: state[`${k}FaceY`], faceScale: state[`${k}FaceScale`], hairMask: state[`${k}HairMask`],
        imgFlip: state[`${k}ImgFlip`], imgScale: state[`${k}ImgScale`],
        bodyFacing: state[`${k}BodyFacing`] ?? 0, showSideFace: state[`${k}ShowSideFace`] !== false,
        rig: getPawnRig(state, k.toUpperCase())
      };
    }

    function buildHairLayerSVG(hair, gaze) {
      const gx = gaze === 'left' ? -5 : gaze === 'right' ? 5 : 0;
      if (hair === 'none') return '';
      if (hair === 'hat') {
        return `<g transform="translate(${gx}, -78)"><path d="M -30 -8 L -22 -36 Q 0 -42 22 -36 L 30 -8 Z" fill="#291d16" stroke="#140c08" stroke-width="4" /><ellipse cx="0" cy="-8" rx="48" ry="8" fill="#38281e" stroke="#140c08" stroke-width="4" /></g>`;
      }
      if (hair === 'parted') {
        return `<g transform="translate(${gx}, -78)"><path d="M -38 -4 C -38 -36, 38 -36, 38 -4 C 24 -18, 6 -22, -4 -8 C -16 -20, -28 -16, -38 -4 Z" fill="#2c1e16" stroke="#140c08" stroke-width="3.8" /></g>`;
      }
      return `<g transform="translate(${gx}, -78)"><path d="M -38 -2 C -38 -38, 38 -38, 38 -2 L 26 -8 L 16 1 L 2 -7 L -12 1 L -26 -8 Z" fill="#2c1e16" stroke="#140c08" stroke-width="3.8" stroke-linejoin="round" /></g>`;
    }

    function buildBackdropPresetSVG(preset, minX, minY, w, h) {
      if (preset === 'trumanSky') {
        return `<g><rect x="${minX}" y="${minY}" width="${w}" height="${h * 0.65}" fill="#bae6fd" /><rect x="${minX}" y="${minY + h * 0.65}" width="${w}" height="${h * 0.35}" fill="#38bdf8" /><line x1="${minX}" y1="${minY + h * 0.65}" x2="${minX + w}" y2="${minY + h * 0.65}" stroke="#0284c7" stroke-width="3" /></g>`;
      }
      if (preset === 'noirAlley') {
        return `<g><rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="#1e293b" /><circle cx="${minX + w * 0.5}" cy="${minY + h * 0.32}" r="110" fill="#fde68a" opacity="0.16" /></g>`;
      }
      if (preset === 'crimsonCurtain') {
        return `<g><rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="#7f1d1d" /><path d="M ${minX} ${minY} Q ${minX + w * 0.25} ${minY + 80} ${minX + w * 0.5} ${minY + 25} Q ${minX + w * 0.75} ${minY + 80} ${minX + w} ${minY} L ${minX + w} ${minY + 55} Q ${minX + w * 0.75} ${minY + 130} ${minX + w * 0.5} ${minY + 65} Q ${minX + w * 0.25} ${minY + 130} ${minX} ${minY + 55} Z" fill="#b91c1c" /></g>`;
      }
      if (preset === 'mistForest') {
        return `<g><rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="#e2e8f0" /><ellipse cx="${minX + w * 0.5}" cy="${minY + h * 0.85}" rx="${w * 0.45}" ry="80" fill="#f8fafc" opacity="0.7" /></g>`;
      }
      return '';
    }

    function build2DWoodenPawnSVG(item, allObjs, state) {
      const { id, label, x, z, emotion, inverted, hair, coat, gaze, sit, riser } = item;
      const proj = stageToScreen(x, z);
      const riserPx = (riser || 0) * 58;
      const sitOffsetY = sit ? 24 : 0;
      // The face is carved into the head: it turns with bodyFacing (relAngle), never chases the camera.
      const bodyFacing = getPawnBodyFacingForItem(state, item) ?? 0;
      const bodyRel = getPawnRelativeBodyAngle(bodyFacing);
      const bodyShowsBack = Math.abs(bodyRel) > VECTOR_PROFILE_MAX_DEG;
      // Kept for the hair layer / custom-pawn context: which way the head reads on screen
      const relGaze = bodyShowsBack ? 'back' : bodyRel >= 35 ? 'right' : bodyRel <= -35 ? 'left' : 'front';
      const actingGaze = gaze === 'back' ? 'back' : MANUAL_GAZE_VECTORS[gaze] ? gaze : 'front';
      // Eyes: manual fixed gaze vector only (no camera-relative glance)
      const vectorFaceOpts = bodyShowsBack || actingGaze === 'back'
        ? null
        : PAINTED_FACE_PROTO
          ? { faceMode: 'painted', alphaDeg: Math.max(-90, Math.min(90, bodyRel)), gaze: actingGaze, gazeVec: getManualFixedGazeVector(actingGaze) }
        : Math.abs(bodyRel) <= VECTOR_FRONT_MAX_DEG
          ? { faceMode: 'fixed', alphaDeg: bodyRel, sphereR: 27, gaze: actingGaze, gazeVec: getManualFixedGazeVector(actingGaze) }
          : { faceMode: 'profile', ...getProfileParams(bodyRel), profileOffsetX: 9, gaze: 'front', gazeVec: getProfileFixedGazeVector(actingGaze) };
      const isFlatMode = state.flatPawnMode !== false;

      const lightProf = computePawnLightingProfile(item, allObjs, state);
      const isSilhouette = lightProf.mode === 'backSilhouette';
      const isUnlit = lightProf.mode === 'unlitDark';

      const bodyFill = inverted ? '#14161f' : isSilhouette ? '#0d1018' : isUnlit ? '#46382b' : '#e6c697';
      const innerHighlightFill = inverted ? '#1e2230' : isSilhouette ? '#151924' : isUnlit ? '#524233' : '#f0d8b2';
      const outlineCol = inverted ? '#f43f5e' : isSilhouette ? (lightProf.rimColor || '#fde68a') : '#231f20';
      const faceStroke = inverted ? '#f43f5e' : isSilhouette ? (lightProf.rimColor || '#fde68a') : '#231f20';
      const coatFill = isSilhouette ? '#151b28' : isUnlit ? '#2e2e34' : coat;

      let angleBadgeText = lightProf.summaryTag || '';
      if (isUnlit) angleBadgeText = '🌑 조명 밖';
      if (lightProf.occluded) angleBadgeText = '👤 앞 사물에 가려짐';

      const torsoPathD = sit
        ? 'M -29 -12 L -21 -58 Q 0 -63 21 -58 L 29 -12 Z'
        : 'M -30 -12 C -26 -42, -19 -68, -17 -86 L 17 -86 C 19 -68, 26 -42, 30 -12 Z';
      const coatPathD = sit
        ? 'M -25 -20 L -19 -56 Q 0 -60 19 -56 L 25 -20 Z'
        : 'M -26 -26 C -23 -50, -18 -70, -16 -84 L 16 -84 C 18 -70, 23 -50, 26 -26 Z';

      const bodyClipId = `pawn-body-clip-${id}`;
      const headClipId = `pawn-head-clip-${id}`;

      const bodyShadeLayersHTML = (lightProf.layers || []).map(l => `<path d="${torsoPathD}" fill="${l.grad}" opacity="${l.opacity.toFixed(2)}" />`).join('');
      const headShadeLayersHTML = (lightProf.layers || []).map(l => `<circle cx="0" cy="-118" r="27.5" fill="${l.grad}" opacity="${l.opacity.toFixed(2)}" />`).join('');
      const bodyRimHTML = (lightProf.bodyRimOffsets || []).map(r => `<path d="${torsoPathD}" transform="translate(${r.dx}, ${r.dy})" fill="none" stroke="${r.stroke}" stroke-width="${r.width}" stroke-linecap="round" opacity="${r.opacity.toFixed(2)}" />`).join('');
      const headRimHTML = (lightProf.headRimCircles || []).map(r => `<circle cx="${r.cx}" cy="${r.cy + 12}" r="27" fill="none" stroke="${r.stroke}" stroke-width="${r.width}" opacity="${r.opacity.toFixed(2)}" />`).join('');

      const gelTintHTML = (lightProf.tintColor && lightProf.tintOpacity > 0.04 && !inverted && !isSilhouette)
        ? `<rect x="-36" y="-155" width="72" height="160" fill="${lightProf.tintColor}" opacity="${lightProf.tintOpacity.toFixed(2)}" style="mix-blend-mode: soft-light;" />`
        : '';

      const blurAttr = (state.depthBlur && proj.depthT < 0.24)
        ? 'filter="url(#blur-upstage)"'
        : (state.depthBlur && proj.depthT < 0.44) ? 'filter="url(#blur-midstage)"' : '';

      const look = getPawnLookForItem(state, item);
      const pawnAsset = look.assetId && globalPawnLibrary[look.assetId] ? globalPawnLibrary[look.assetId] : null;
      if (pawnAsset) {
        return buildCustomImagePawnSVG(item, state, pawnAsset, look, {
          proj, riserPx, sitOffsetY, relGaze, isFlatMode, lightProf,
          isSilhouette, isUnlit, faceStroke, angleBadgeText, blurAttr
        });
      }

      return `
        <g class="draggable-actor" data-actor="${id}" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})" ${blurAttr}>
          <ellipse cx="0" cy="3" rx="36" ry="9" fill="rgba(0,0,0,0.32)" filter="url(#shadow-contact-umbra)" />
          ${riserPx > 2 ? `
            <g>
              <rect x="-46" y="${-riserPx}" width="92" height="${riserPx}" rx="3" fill="#7c4d2b" stroke="#231f20" stroke-width="3" />
              <text x="0" y="${-riserPx / 2 + 4}" fill="#fef08a" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">+${riser.toFixed(1)}m</text>
            </g>
          ` : ''}
          <g transform="translate(0, ${-riserPx + sitOffsetY})">
            <clipPath id="${bodyClipId}"><path d="${torsoPathD}" /></clipPath>
            <ellipse cx="0" cy="0" rx="35" ry="8.5" fill="${bodyFill}" stroke="${outlineCol}" stroke-width="2.8" />
            <path d="M -35 -3 L -32 -14 Q 0 -8 32 -14 L 35 -3 Z" fill="${bodyFill}" stroke="${outlineCol}" stroke-width="2.8" />
            <path d="${torsoPathD}" fill="${bodyFill}" stroke="${outlineCol}" stroke-width="2.8" />
            <path d="${coatPathD}" fill="${coatFill}" stroke="${outlineCol}" stroke-width="2.6" />
            <g clip-path="url(#${bodyClipId})" pointer-events="none">
              ${gelTintHTML}
              ${bodyShadeLayersHTML}
              ${bodyRimHTML}
              ${lightProf.occluded ? `<rect x="-38" y="-95" width="76" height="95" fill="rgba(5,5,9,0.45)" />` : ''}
            </g>
            <ellipse cx="0" cy="${sit ? -58 : -86}" rx="20" ry="6" fill="${coatFill}" stroke="${outlineCol}" stroke-width="2.6" />
            <g transform="translate(0, ${sit ? -28 : 0})">
              <clipPath id="${headClipId}"><circle cx="0" cy="-118" r="26.5" /></clipPath>
              <circle cx="0" cy="-118" r="27" fill="${bodyFill}" stroke="${outlineCol}" stroke-width="2.8" />
              <path d="M -5 -143 A 26 26 0 0 0 -5 -93 A 19 26 0 0 1 -5 -143 Z" fill="${innerHighlightFill}" opacity="0.68" pointer-events="none" />
              <g clip-path="url(#${headClipId})" pointer-events="none">
                ${gelTintHTML}
                ${headShadeLayersHTML}
                ${headRimHTML}
                ${lightProf.occluded ? `<circle cx="0" cy="-118" r="26.5" fill="rgba(5,5,9,0.45)" />` : ''}
              </g>
              <g transform="translate(0, -117)">
                ${vectorFaceOpts ? buildPawnFaceRigSVG({ emotion, isFlatMode, inkColor: faceStroke, rig: getVectorPawnFaceRig(look.rig), highlights: !inverted && !isSilhouette && !isUnlit, ...vectorFaceOpts }) : ''}
              </g>
              ${(!isFlatMode && hair && hair !== 'none') ? `<g transform="translate(0, -42) scale(0.78)">${buildHairLayerSVG(hair, relGaze)}</g>` : ''}
            </g>
            <g transform="translate(0, ${sit ? -136 : -164})">
              ${buildPawnNameTagSVG(label, coat, state.showBeamGuide ? angleBadgeText : '')}
            </g>
          </g>
        </g>
      `;
    }

    // '말 C' → 'C', '햄릿' → '햄'  (single glyph tag for plan view & minimap dots)
    function getPawnShortTag(name) {
      const nm = String(name || '').trim();
      const m = nm.match(/^말\s*(\S+)$/);
      const src = m ? m[1] : nm;
      return [...src].slice(0, m ? 2 : 1).join('') || '?';
    }

    function escapePawnLabelText(str) {
      return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function buildPawnNameTagSVG(label, coat, badgeText) {
      // shooting view: name tags only when 🏷️ 이름표 is on (and never the editor's angle badge)
      if (isCaptureCleanView()) {
        if (!captureSettings.includeNameplates) return '';
        badgeText = '';
      }
      const safeLabel = escapePawnLabelText(label);
      const textLen = [...String(label ?? '')].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 0x2000 ? 10.5 : 6.4), 0);
      const tagW = Math.max(56, Math.round(textLen + 30));
      const halfW = tagW / 2;
      return `
        <rect x="${-halfW}" y="-12" width="${tagW}" height="18" rx="5" fill="#fffdf9" stroke="#231f20" stroke-width="2" />
        <circle cx="${-halfW + 11}" cy="-3" r="3.5" fill="${coat}" />
        <text x="4" y="0.5" fill="#231f20" font-size="10.5" font-weight="900" text-anchor="middle">${safeLabel}</text>
        ${badgeText ? `
          <rect x="-64" y="-33" width="128" height="17" rx="5" fill="#fde047" stroke="#231f20" stroke-width="1.5" />
          <text x="0" y="-21.5" fill="#18181b" font-size="8.8" font-weight="900" text-anchor="middle">${badgeText}</text>
        ` : ''}
      `;
    }

    // Custom uploaded wooden-pawn image (feet grounded at y = 0, expression overlay on blank wooden head)
    function buildCustomImagePawnSVG(item, state, asset, look, ctx) {
      const { id, label, emotion, inverted, coat, riser } = item;
      const { proj, riserPx, sitOffsetY, isFlatMode, lightProf, isSilhouette, isUnlit, faceStroke, angleBadgeText, blurAttr } = ctx;
      // 'front' (정면 보기) stays centred while the camera is only slightly orbited, instead of
      // No camera-relative gaze here: the expression is fixed to the head of the side being shown.
      // The pawn's own gaze is a manual fixed glance ('front' / 'center' = dead centre).
      const actingGaze = (item.gaze === 'center' || !item.gaze) ? 'front' : item.gaze;

      const sc = clampPawnScale(look.imgScale ?? 1.0);
      const flip = !!look.imgFlip;
      const useTransparent = look.bgRemove !== false;
      const overlayFace = look.overlayFace !== false;

      // 360° view: camera yaw vs. body facing → front / right / left / back image
      const viewKind = selectPawnBodyView(asset, look.bodyFacing);
      // A mirrored pawn shows the opposite side image (mirrored back into the wanted direction)
      let dataKind = viewKind;
      if (flip && viewKind !== 'front' && viewKind !== 'back') {
        const other = PAWN_MIRROR_VIEW[viewKind];
        dataKind = asset.views?.[other] ? other : viewKind;
      }
      const isSide = dataKind === 'left' || dataKind === 'right';
      // Phase 6.5: 3/4 front views (two-eye turned face) and back diagonals (no face)
      const isQuarter = dataKind === 'frontLeft' || dataKind === 'frontRight';
      const isBackDiag = dataKind === 'backLeft' || dataKind === 'backRight';
      const sideView = (isSide || isQuarter) ? getPawnAssetView(asset, dataKind) : null;
      const mirrorSign = flip ? -1 : 1;

      let href;
      let backFallback = false;
      if (isBackDiag) {
        href = asset.views[dataKind].dataUrl;
      } else if (isQuarter) {
        href = sideView.dataUrl;
      } else if (viewKind === 'back') {
        href = asset.views?.back?.dataUrl || asset.autoBackDataUrl;
        if (!href) {
          // Single-image pawn: build the wooden backplate once (async, cached in the library)
          if (typeof ensureAutoWoodBackplate === 'function') ensureAutoWoodBackplate(asset);
          href = asset.dataUrl;
          backFallback = true;
        }
      } else if (isSide) {
        href = sideView.dataUrl;
      } else {
        href = useTransparent ? asset.dataUrl : (asset.rawDataUrl || asset.dataUrl);
      }

      // Face anchor — locked to the FRONT values in every view, so turning front ↔ 3/4 ↔ side never makes
      // the face drop or resize: faceY, faceScale and the whole rig (eye spacing, mouth gap, stroke,
      // sphere wrap) always come from the pawn's front settings. Per-view faceY / faceScale stored in
      // the library are ignored here. Only the horizontal anchor and a restrained head turn change.
      const perView = isSide || isQuarter;
      const baseFaceX = clampPawnFaceX(look.faceX ?? PAWN_FACE_X_DEFAULT);
      const faceY = clampPawnFaceY(look.faceY ?? PAWN_FACE_Y_DEFAULT);
      const faceScale = clampPawnFaceScale(look.faceScale ?? PAWN_FACE_SCALE_DEFAULT);
      const viewSign = (viewKind === 'right' || viewKind === 'frontRight') ? 1 : -1;   // on-screen facing
      const clampRel = (v, lo, hi) => Math.max(baseFaceX + lo, Math.min(baseFaceX + hi, v));
      let faceX = baseFaceX;
      if (isQuarter) {
        // true 45° axis: front X ± 13 (kept within ±18; not via clampPawnFaceX, which rounds and
        // would break the exact left/right mirror)
        const quarterShift = Math.min(QUARTER_FACE_DX_MAX, QUARTER_FACE_DX);
        faceX = Math.max(PAWN_FACE_X_MIN, Math.min(PAWN_FACE_X_MAX, baseFaceX + viewSign * quarterShift));
      } else if (isSide) {
        const stored = Number.isFinite(sideView?.faceX) ? mirrorSign * sideView.faceX : baseFaceX + viewSign * SIDE_FACE_DX;
        faceX = clampPawnFaceX(viewSign > 0 ? clampRel(stored, SIDE_FACE_DX_MIN, SIDE_FACE_DX_MAX) : clampRel(stored, -SIDE_FACE_DX_MAX, -SIDE_FACE_DX_MIN));
      }
      // headTurn only shapes the front (head-fixed sphere) face; 3/4 and profile layouts ignore it
      const rig = look.rig || normalizePawnRig(null);
      const faceMaskUrl = perView ? sideView.faceMaskUrl : asset.faceMaskUrl;
      const faceAllowed = viewKind !== 'back' && !isBackDiag && (!perView || look.showSideFace !== false);

      // Reference box: x = -62·sc, y = (-140 + 8)·sc = -132·sc, 124·sc × 148·sc, xMidYMax meet.
      // Drawn as an unscaled box (-62, -140, 124, 148) inside translate(0, 8·sc) scale(sc), so the body
      // image, the hair mask and the face all share one fixed user space (mask never drifts).
      const IMG_BOX = 'x="-62" y="-140" width="124" height="148" preserveAspectRatio="xMidYMax meet"';

      // Lighting response from the already computed lightProf (optics engine untouched)
      const filters = [];
      if (lightProf.mode === 'flatWhite') {
        filters.push('brightness(1)');
      } else if (isUnlit) {
        filters.push('brightness(0.28)');
      } else if (isSilhouette) {
        const rim = lightProf.rimColor || '#fde68a';
        filters.push('brightness(0.16)');
        filters.push(`drop-shadow(0 0 2px ${rim})`);
        filters.push(`drop-shadow(0 0 5px ${rim})`);
      } else {
        const b = Math.max(0.45, Math.min(1.12, 0.48 + 0.65 * (lightProf.totalHit || 0)));
        filters.push(`brightness(${b.toFixed(3)})`);
      }
      if (backFallback) filters.push('sepia(0.7) brightness(0.62)');   // until the wooden backplate is ready
      if (inverted) filters.push('invert(1)');
      const filterCss = filters.join(' ');

      const flipAttr = flip ? 'transform="scale(-1, 1)"' : '';
      const nameTagY = -132 * sc - 14;

      // Hair occlusion: the wooden-face mask (white = exposed wood) uses the very same box and flip as
      // the body image. The mask region is a generous fixed user-space window so a face pushed off-centre
      // by gaze / head-turn is never clipped by the mask bounds — only by the hair itself.
      const maskId = `face-clip-mask-${id}`;
      // Front: hair mask as before. Side: only a v2 safe-silhouette mask is trusted — an old colour-BFS
      // side mask (often solid black for blonde / brown hair) would erase the profile, so it is skipped.
      const sideMaskTrusted = isSide && typeof isSideViewMaskTrusted === 'function' && isSideViewMaskTrusted(dataKind, sideView.dataUrl);
      // 3/4 views only ever store the safe silhouette mask (Phase 6.5), so it is always trusted
      const useHairMask = overlayFace && look.hairMask !== false && !!faceMaskUrl && (isSide ? sideMaskTrusted : isQuarter ? true : useTransparent);
      const maskDefSVG = useHairMask
        ? `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-160" y="-220" width="320" height="260">
             <rect x="-160" y="-220" width="320" height="260" fill="#000" />
             <g ${flipAttr}><image href="${faceMaskUrl}" ${IMG_BOX} /></g>
           </mask></defs>`
        : '';

      // 3-layer carved face: ① screen rim highlight ② multiply ink ③ blush / tears.
      // Silhouette / inverted pawns fall back to a single flat rim-coloured line. Never on the back view.
      const plainFace = isSilhouette || inverted || isUnlit;
      // The face is carved into the head and turns with the body (relAngle), never with the camera:
      //   front image ≤ 58°  → head-fixed sphere, alpha = clamp(rel, ±45) · 0.85 (+ 35 % acting glance)
      //   side image          → true profile (one eye, side brow, profile mouth) of that view
      //   front image > 58°   → profile drawn on the front image (1-image pawn turning away)
      //   back                → no face. An explicit "등 돌리기" (gaze back) also hides the front face.
      // relAngle only picks WHICH face composition is shown (like the image view above). Once chosen,
      // the face is painted on: no camera-driven sphere rotation (alphaDeg 0) or profile sliding
      // (profileDelta 0) — only the manual gaze vector moves the eyes.
      const bodyRel = getPawnRelativeBodyAngle(look.bodyFacing);
      const manualVec = getManualFixedGazeVector(actingGaze);
      const profileVec = getProfileFixedGazeVector(actingGaze);
      let faceModeOpts;
      if (isSide) {
        faceModeOpts = { faceMode: 'profile', profileDir: viewKind === 'left' ? -1 : 1, profileDelta: 0, profileOffsetX: 0, gaze: 'front', gazeVec: profileVec };
      } else if (isQuarter) {
        // 3/4 view: explicit mirrored 45° layout (near / far eye, mouth on the nose line), same heights as front
        faceModeOpts = { faceMode: 'quarter', quarterDir: viewSign, gaze: actingGaze, gazeVec: manualVec };
      } else if (Math.abs(bodyRel) > SINGLE_IMAGE_PROFILE_DEG) {
        faceModeOpts = { faceMode: 'profile', profileDir: bodyRel >= 0 ? 1 : -1, profileDelta: 0, profileOffsetX: 6, gaze: 'front', gazeVec: profileVec };
      } else {
        faceModeOpts = { faceMode: 'fixed', alphaDeg: 0, gaze: actingGaze, gazeVec: manualVec };
      }
      if (PAINTED_FACE_PROTO) {
        // v2: one front face painted on the head, turned to match the body. Sheet pawns use the
        // angle their shown image was drawn at (front 0 · 3/4 ±45 · side ±90) so face and image agree;
        // a 1-image pawn turns smoothly with the body. The head axis stays on the front faceX.
        const singleImage = !asset.views?.left && !asset.views?.right && !isPawnAsset8View(asset);
        const viewAlpha = { front: 0, frontRight: 45, frontLeft: -45, right: 90, left: -90 }[viewKind] ?? 0;
        const alphaDeg = singleImage ? Math.max(-90, Math.min(90, bodyRel)) : viewAlpha;
        faceModeOpts = { faceMode: 'painted', alphaDeg, gaze: actingGaze, gazeVec: manualVec };
        faceX = baseFaceX;
      }
      const faceSVG = (overlayFace && faceAllowed && (isSide || actingGaze !== 'back'))
        ? `${maskDefSVG}
           ${buildPawnFaceRigSVG({
             emotion, isFlatMode, rig, ...faceModeOpts,
             inkColor: plainFace ? faceStroke : FACE_INK_COLOR,
             layered: !plainFace,
             highlights: !plainFace,
             maskAttr: useHairMask ? `mask="url(#${maskId})"` : '',
             innerTransform: `translate(${faceX}, ${faceY}) scale(${faceScale.toFixed(3)})`
           })}`
        : '';

      return `
        <g class="draggable-actor" data-actor="${id}" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})" ${blurAttr}>
          <ellipse cx="0" cy="3" rx="${(36 * sc).toFixed(1)}" ry="9" fill="rgba(0,0,0,0.32)" filter="url(#shadow-contact-umbra)" />
          ${riserPx > 2 ? `
            <g>
              <rect x="-46" y="${-riserPx}" width="92" height="${riserPx}" rx="3" fill="#7c4d2b" stroke="#231f20" stroke-width="3" />
              <text x="0" y="${-riserPx / 2 + 4}" fill="#fef08a" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">+${riser.toFixed(1)}m</text>
            </g>
          ` : ''}
          <g transform="translate(0, ${-riserPx + sitOffsetY})">
            <g transform="translate(0, ${(8 * sc).toFixed(2)}) scale(${sc.toFixed(3)})">
              <g style="filter: ${filterCss};">
                <g ${flipAttr}><image href="${href}" ${IMG_BOX} /></g>
              </g>
              ${faceSVG}
            </g>
            <g transform="translate(0, ${nameTagY.toFixed(1)})">
              ${buildPawnNameTagSVG(label, coat, state.showBeamGuide ? angleBadgeText : '')}
            </g>
          </g>
        </g>
      `;
    }

    function buildPracticalPropSVG(prop) {
      const proj = stageToScreen(prop.x, prop.z);
      if (prop.type === 'practicalLamp') {
        return `
          <g class="draggable-actor" data-actor="practicalLamp" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            <circle cx="0" cy="-95" r="36" fill="#fbbf24" opacity="0.45" filter="url(#shadow-soft-penumbra)" />
            <ellipse cx="0" cy="0" rx="18" ry="5" fill="#44403c" stroke="#18181b" stroke-width="2.5" />
            <rect x="-3" y="-82" width="6" height="82" fill="#78716c" stroke="#18181b" stroke-width="2" />
            <polygon points="-14,-114 14,-114 24,-80 -24,-80" fill="#fef08a" stroke="#18181b" stroke-width="2.8" />
            <circle cx="0" cy="-92" r="8" fill="#ffffff" />
          </g>
        `;
      }
      if (prop.type === 'practicalLantern') {
        return `
          <g class="draggable-actor" data-actor="practicalLantern" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            <circle cx="0" cy="-24" r="28" fill="#fde68a" opacity="0.55" filter="url(#shadow-soft-penumbra)" />
            <rect x="-11" y="-38" width="22" height="32" rx="4" fill="#fef3c7" stroke="#18181b" stroke-width="2.5" />
            <path d="M -9 -38 Q 0 -52 9 -38" fill="none" stroke="#18181b" stroke-width="2.5" />
            <rect x="-14" y="-6" width="28" height="6" rx="2" fill="#44403c" stroke="#18181b" stroke-width="2" />
            <circle cx="0" cy="-22" r="6" fill="#ffffff" />
          </g>
        `;
      }
      if (prop.type === 'practicalNeon') {
        const col = prop.color || '#f43f5e';
        return `
          <g class="draggable-actor" data-actor="practicalNeon" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            <rect x="-110" y="-175" width="220" height="24" rx="12" fill="${col}" opacity="0.45" filter="url(#shadow-soft-penumbra)" />
            <rect x="-95" y="-168" width="190" height="10" rx="5" fill="#ffffff" stroke="${col}" stroke-width="3.5" />
          </g>
        `;
      }
      return '';
    }

    // ---------------------------------------------------------------------------------
    // [S] SPRITE-STACKED PROPS (v3 prototype) — a prop is a small voxel model cut into thin
    //     horizontal slices. Each slice is a top-down pixel image laid on the stage plane at its own
    //     height (affine map through project3D, the same trick the wall shadows use) and the slices
    //     are drawn bottom → top. The prop therefore turns and tilts with the camera like a real
    //     object instead of facing the viewer. Slice images are baked once into the stage <defs>
    //     and reused with <use>, so a re-render only writes transforms.
    // ---------------------------------------------------------------------------------
    const STACKED_PROPS_PROTO = false;       // v3 prototype switch (rejected look; superseded by PROPS_3D)
    const STACK_CELL_M = 0.03;               // voxel size (m)
    const STACK_PX_PER_CELL = 8;             // texture pixels per voxel (smooth-scaled, so edges stay clean)
    const STACK_MAX_GAP_PX = 0.7;            // slices are added until neighbours sit ≤ this many px apart
    const STACK_OUTLINE_PX = 3;              // silhouette outline width in texture px (one outline pass per prop)
    const STACK_SIDE_SHADE = 0.72;           // side faces: the slice rim in a darker wood (never solid ink)
    const STACK_TOP_SHADE = 1.12;            // top faces: a touch lighter
    const STACK_INK = '#180e07';

    // Models: boxes in local metres (x = width, z = depth toward the audience, y = up)
    const STACK_MODELS = {
      table: {
        boxes: [
          { x: [-0.65, 0.65], z: [-0.38, 0.38], y: [0.72, 0.78], c: '#a86f44' },          // top
          { x: [-0.58, 0.58], z: [-0.31, 0.31], y: [0.64, 0.72], c: '#784b2a' },          // apron
          { x: [-0.58, -0.52], z: [-0.31, -0.25], y: [0, 0.72], c: '#5e371f' },           // legs
          { x: [0.52, 0.58], z: [-0.31, -0.25], y: [0, 0.72], c: '#5e371f' },
          { x: [-0.58, -0.52], z: [0.25, 0.31], y: [0, 0.72], c: '#5e371f' },
          { x: [0.52, 0.58], z: [0.25, 0.31], y: [0, 0.72], c: '#5e371f' }
        ]
      },
      chair: {
        boxes: [
          { x: [-0.24, 0.24], z: [-0.22, 0.22], y: [0.42, 0.48], c: '#a86f44' },          // seat
          { x: [-0.22, -0.16], z: [0.14, 0.2], y: [0, 0.42], c: '#5e371f' },              // front legs
          { x: [0.16, 0.22], z: [0.14, 0.2], y: [0, 0.42], c: '#5e371f' },
          { x: [-0.22, -0.16], z: [-0.22, -0.16], y: [0, 0.96], c: '#5e371f' },           // back legs → back posts
          { x: [0.16, 0.22], z: [-0.22, -0.16], y: [0, 0.96], c: '#5e371f' },
          { x: [-0.16, 0.16], z: [-0.22, -0.17], y: [0.62, 0.9], c: '#8b5a36' }           // backrest
        ]
      }
    };
    const STACK_PROP_MODEL = { table: 'table', chairA: 'chair', chairB: 'chair' };

    const stackModelCache = {};
    // Voxelise a model once: unique slice textures (top-down images) + which texture each layer uses
    function getStackModel(key) {
      if (stackModelCache[key]) return stackModelCache[key];
      const model = STACK_MODELS[key];
      const b = model.boxes;
      const xmin = Math.min(...b.map(o => o.x[0])), xmax = Math.max(...b.map(o => o.x[1]));
      const zmin = Math.min(...b.map(o => o.z[0])), zmax = Math.max(...b.map(o => o.z[1]));
      const ymax = Math.max(...b.map(o => o.y[1]));
      const cols = Math.round((xmax - xmin) / STACK_CELL_M), rows = Math.round((zmax - zmin) / STACK_CELL_M);
      const layers = Math.round(ymax / STACK_CELL_M);
      const cellAt = (i, j, k) => {          // colour of voxel (col, row, layer) or null
        if (i < 0 || j < 0 || k < 0 || i >= cols || j >= rows || k >= layers) return null;
        const x = xmin + (i + 0.5) * STACK_CELL_M, z = zmin + (j + 0.5) * STACK_CELL_M, y = (k + 0.5) * STACK_CELL_M;
        for (let n = b.length - 1; n >= 0; n--) {
          const o = b[n];
          if (x >= o.x[0] && x < o.x[1] && z >= o.z[0] && z < o.z[1] && y >= o.y[0] && y < o.y[1]) return o.c;
        }
        return null;
      };
      const textures = [];                   // { id, url }
      const sigToTex = {};
      const layerTex = [];
      const P = STACK_PX_PER_CELL;
      const M = STACK_OUTLINE_PX;
      for (let k = 0; k < layers; k++) {
        // Cell shading: outline where the shape ends sideways, a lighter top where nothing sits above
        const cells = [];
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const c = cellAt(i, j, k);
          if (!c) { cells.push('.'); continue; }
          const edge = !cellAt(i - 1, j, k) || !cellAt(i + 1, j, k) || !cellAt(i, j - 1, k) || !cellAt(i, j + 1, k);
          const top = !cellAt(i, j, k + 1);
          cells.push(edge ? `E${c}` : top ? `T${c}` : c);
        }
        const sig = cells.join('|');
        if (cells.every(v => v === '.')) { layerTex.push(null); continue; }
        if (sigToTex[sig] === undefined) {
          // Colour slice: rim = side face (darker wood), top = lighter, inside = base colour
          const cv = document.createElement('canvas');
          cv.width = cols * P + M * 2; cv.height = rows * P + M * 2;
          const g = cv.getContext('2d');
          // Outline slice: the same footprint grown by M px, in ink (drawn under every colour slice)
          const ov = document.createElement('canvas');
          ov.width = cv.width; ov.height = cv.height;
          const og = ov.getContext('2d');
          og.fillStyle = STACK_INK;
          cells.forEach((v, idx) => {
            if (v === '.') return;
            const i = idx % cols, j = Math.floor(idx / cols);
            const kind = v[0] === 'E' || v[0] === 'T' ? v[0] : '';
            const base = kind ? v.slice(1) : v;
            g.fillStyle = kind === 'E' ? shadeHex(base, STACK_SIDE_SHADE) : kind === 'T' ? shadeHex(base, STACK_TOP_SHADE) : base;
            g.fillRect(M + i * P, M + j * P, P, P);
            og.fillRect(i * P, j * P, P + M * 2, P + M * 2);
          });
          const n = textures.length;
          sigToTex[sig] = n;
          textures.push({ id: `stk-${key}-${n}`, url: cv.toDataURL('image/png'), outlineId: `stk-${key}-${n}-o`, outlineUrl: ov.toDataURL('image/png') });
        }
        layerTex.push(sigToTex[sig]);
      }
      const mm = (M / P) * STACK_CELL_M;     // texture margin (outline room) in metres
      stackModelCache[key] = {
        xmin: xmin - mm, xmax: xmax + mm, zmin: zmin - mm, zmax: zmax + mm, ymax, cols, rows, layers, textures, layerTex,
        w: cols * P + M * 2, h: rows * P + M * 2, footprint: { xmin, xmax, zmin, zmax }
      };
      return stackModelCache[key];
    }

    function shadeHex(hex, k) {
      const n = parseInt(hex.slice(1), 16);
      const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
      return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
    }

    // Slice textures live in a persistent <defs> on the stage SVG (written once per model)
    function ensureStackDefs(key, m) {
      const svg = document.getElementById('stage-svg');
      if (!svg) return;
      let defs = document.getElementById('stack-slice-defs');
      if (!defs) {
        defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.id = 'stack-slice-defs';
        svg.insertBefore(defs, svg.firstChild);
      }
      if (defs.querySelector(`[data-stack-model="${key}"]`)) return;
      const grp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grp.setAttribute('data-stack-model', key);
      grp.innerHTML = m.textures.map(t =>
        `<image id="${t.id}" href="${t.url}" x="0" y="0" width="${m.w}" height="${m.h}" />` +
        `<image id="${t.outlineId}" href="${t.outlineUrl}" x="0" y="0" width="${m.w}" height="${m.h}" />`).join('');
      defs.appendChild(grp);
    }

    // A lit practical (lantern, lamp) standing inside a prop's footprint lights the floor there:
    // the prop's soft contact shadow must not cover the light source (e.g. a lantern under the table)
    function isPracticalLitUnder(wx, wz, halfX, halfZ) {
      const s = stageState;
      if (!s || (s.ambient ?? 100) >= 80) return false;
      const { halfD } = getStageHalfDims();
      const pts = [];
      if (s.practicalLanternOn) pts.push([s.lanternX ?? (s.ax + 0.35), s.lanternZ ?? (s.az + 0.05)]);
      if (s.practicalLampOn) pts.push([s.lampX ?? -2.2, s.lampZ ?? -0.15]);
      return pts.some(([x, z]) => Math.abs(x - wx) <= halfX && Math.abs(z * halfD - wz) <= halfZ);
    }

    function buildStackedPropSVG(prop, key, brightnessStyle) {
      const m = getStackModel(key);
      ensureStackDefs(key, m);
      const { halfD } = getStageHalfDims();
      const yawRad = ((prop.yaw || 0) * Math.PI) / 180;
      const cy = Math.cos(yawRad), sy = Math.sin(yawRad);
      const ox = prop.x, oz = prop.z * halfD;
      const P3 = (lx, ly, lz) => project3D(ox + lx * cy - lz * sy, ly, oz + lx * sy + lz * cy);

      // Enough layers that neighbouring slices never leave a visible gap at this camera
      const a = P3(0, 0, 0), top = P3(0, m.ymax, 0);
      const spanPx = Math.hypot(top.screenX - a.screenX, top.screenY - a.screenY);
      const steps = Math.max(m.layers, Math.ceil(spanPx / STACK_MAX_GAP_PX));
      // One outline pass under the whole stack (silhouette ink), then the colour slices bottom → top
      let outline = '', colour = '';
      for (let s = 0; s < steps; s++) {
        const y = ((s + 0.5) / steps) * m.ymax;
        const k = Math.min(m.layers - 1, Math.floor(y / STACK_CELL_M));
        const t = m.layerTex[k];
        if (t === null || t === undefined) continue;
        const d0 = P3(m.xmin, y, m.zmin), d1 = P3(m.xmax, y, m.zmin), d2 = P3(m.xmin, y, m.zmax);
        const mat = computeAffineMatrixFrom3Points(
          { x: 0, y: 0 }, { x: m.w, y: 0 }, { x: 0, y: m.h },
          { x: d0.screenX, y: d0.screenY }, { x: d1.screenX, y: d1.screenY }, { x: d2.screenX, y: d2.screenY });
        if (!mat) continue;
        outline += `<use href="#${m.textures[t].outlineId}" transform="${mat}" />`;
        colour += `<use href="#${m.textures[t].id}" transform="${mat}" />`;
      }
      const html = outline + colour;
      // Soft floor contact shadow under the footprint
      const fp = m.footprint;
      const f = P3(0, 0, 0);
      const fx = P3((fp.xmax - fp.xmin) / 2, 0, 0), fz = P3(0, 0, (fp.zmax - fp.zmin) / 2);
      const rx = Math.max(Math.abs(fx.screenX - f.screenX), Math.abs(fz.screenX - f.screenX)) + 6;
      const ry = Math.max(4, Math.max(Math.abs(fz.screenY - f.screenY), Math.abs(fx.screenY - f.screenY)) + 3);
      const litUnder = isPracticalLitUnder(ox, oz, (fp.xmax - fp.xmin) / 2, (fp.zmax - fp.zmin) / 2);
      return `
        <g class="draggable-actor" data-actor="${prop.type}">
          ${litUnder ? '' : `<ellipse cx="${f.screenX.toFixed(1)}" cy="${f.screenY.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="rgba(0,0,0,0.22)" filter="url(#shadow-contact-umbra)" />`}
          <g ${brightnessStyle}>${html}</g>
        </g>
      `;
    }

    // ---------------------------------------------------------------------------------
    // [3D] REAL 3D SET PIECES (v4 prototype) — toon-shaded three.js models rendered with a camera
    //      that reproduces project3D exactly (same pivot, yaw / pitch, focal length and pan), each
    //      piece cropped to its own screen box (setViewOffset) and placed back into the SVG depth
    //      queue as an <image>. A rendered piece is cached until the camera or the piece changes.
    //      three.js (js/vendor/three.min.js, r160) is loaded on first use; until then the piece
    //      falls back to the v3 stacked / flat drawing.
    // ---------------------------------------------------------------------------------
    const PROPS_3D = true;                   // v4 prototype switch: false = v3 stacked / flat drawings
    const PROP3D_MODEL = { table: 'table', chairA: 'chair', chairB: 'chair', door: 'door' };
    const PROP3D_OUTLINE_M = 0.011;          // ink outline thickness (m)
    const PROP3D_INK = 0x180e07;
    let prop3d = null;
    let prop3dState = 'idle';                // idle → loading → ready | failed

    function ensureProp3D() {
      if (prop3d) return prop3d;
      if (window.THREE) { prop3d = initProp3D(window.THREE); prop3dState = 'ready'; return prop3d; }
      if (prop3dState === 'idle') {
        prop3dState = 'loading';
        const sc = document.createElement('script');
        sc.src = 'js/vendor/three.min.js';
        sc.onload = () => { prop3dState = 'idle'; renderDioramaStage(); };
        sc.onerror = () => { prop3dState = 'failed'; };
        document.head.appendChild(sc);
      }
      return null;
    }

    function initProp3D(THREE) {
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xfff4e2, 0x6b5440, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-3, 6, 5);
      scene.add(key);
      // 3-step toon ramp: shadow / mid / lit
      const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
      ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
      ramp.needsUpdate = true;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
      return { THREE, renderer, scene, camera, ramp, models: {}, cache: {} };
    }

    // One toon part + its ink shell (inverted hull grown by the outline thickness on every axis)
    function prop3dPart(ctx, geo, color, pos, rot) {
      const { THREE } = ctx;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, gradientMap: ctx.ramp }));
      geo.computeBoundingBox();
      const sz = new THREE.Vector3();
      geo.boundingBox.getSize(sz);
      const shell = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: PROP3D_INK, side: THREE.BackSide }));
      shell.scale.set(1 + (2 * PROP3D_OUTLINE_M) / Math.max(0.01, sz.x), 1 + (2 * PROP3D_OUTLINE_M) / Math.max(0.01, sz.y), 1 + (2 * PROP3D_OUTLINE_M) / Math.max(0.01, sz.z));
      g.add(shell, mesh);
      if (pos) g.position.set(pos[0], pos[1], pos[2]);
      if (rot) g.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
      return g;
    }

    // Rounded slab (table top / seat): rounded rectangle extruded upward, centred on its footprint
    function prop3dSlab(ctx, w, d, t, r) {
      const { THREE } = ctx;
      const s = new THREE.Shape();
      const x0 = -w / 2, y0 = -d / 2;
      s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
      s.lineTo(x0 + w, y0 + d - r); s.quadraticCurveTo(x0 + w, y0 + d, x0 + w - r, y0 + d);
      s.lineTo(x0 + r, y0 + d); s.quadraticCurveTo(x0, y0 + d, x0, y0 + d - r);
      s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      const bev = Math.min(0.008, t / 4);
      const geo = new THREE.ExtrudeGeometry(s, { depth: t - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 6 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, bev, 0);
      return geo;
    }

    // Tapered square leg standing on the floor (top radius rT, bottom rB, height h)
    function prop3dLeg(ctx, rT, rB, h) {
      const geo = new ctx.THREE.CylinderGeometry(rT, rB, h, 4, 1);
      geo.rotateY(Math.PI / 4);
      geo.translate(0, h / 2, 0);
      return geo;
    }

    function buildProp3DModel(ctx, kind) {
      const { THREE } = ctx;
      const root = new THREE.Group();
      if (kind === 'table') {
        const top = '#b07a4a', apron = '#7c4f2c', leg = '#6b4226';
        root.add(prop3dPart(ctx, prop3dSlab(ctx, 1.3, 0.76, 0.05, 0.05), top, [0, 0.73, 0]));
        [[0, -0.33, 1.1, 0.02], [0, 0.33, 1.1, 0.02], [-0.56, 0, 0.02, 0.6], [0.56, 0, 0.02, 0.6]].forEach(([x, z, w, d]) =>
          root.add(prop3dPart(ctx, new THREE.BoxGeometry(w, 0.08, d), apron, [x, 0.69, z])));
        [[-0.56, -0.33], [0.56, -0.33], [-0.56, 0.33], [0.56, 0.33]].forEach(([x, z]) =>
          root.add(prop3dPart(ctx, prop3dLeg(ctx, 0.036, 0.026, 0.73), leg, [x, 0, z])));
      } else if (kind === 'chair') {
        const seat = '#b07a4a', wood = '#6b4226', back = '#8b5a36';
        root.add(prop3dPart(ctx, prop3dSlab(ctx, 0.46, 0.44, 0.045, 0.04), seat, [0, 0.43, 0.01]));
        [[-0.19, 0.18], [0.19, 0.18]].forEach(([x, z]) => root.add(prop3dPart(ctx, prop3dLeg(ctx, 0.024, 0.019, 0.43), wood, [x, 0, z])));
        // back legs rise into the back posts, leaning back slightly
        [-0.19, 0.19].forEach(x => root.add(prop3dPart(ctx, prop3dLeg(ctx, 0.022, 0.024, 0.98), wood, [x, 0, -0.18], [-0.08, 0, 0])));
        root.add(prop3dPart(ctx, new THREE.BoxGeometry(0.42, 0.075, 0.03), back, [0, 0.9, -0.25], [-0.08, 0, 0]));     // top rail
        root.add(prop3dPart(ctx, new THREE.BoxGeometry(0.42, 0.04, 0.025), back, [0, 0.66, -0.23], [-0.08, 0, 0]));    // mid rail
        [-0.07, 0.07].forEach(x => root.add(prop3dPart(ctx, new THREE.BoxGeometry(0.035, 0.22, 0.02), back, [x, 0.78, -0.24], [-0.08, 0, 0])));
      } else if (kind === 'door') {
        // Free-standing stage door: frame + header, stage jacks behind, leaf hinged on the stage-left jamb
        const frame = '#6b3e23', trim = '#8d5532', leafC = '#8d5532', panel = '#7a4729', brace = '#5e371f';
        const W = 0.92, H = 2.12, JW = 0.09, JD = 0.14;
        [-1, 1].forEach(sd => root.add(prop3dPart(ctx, new THREE.BoxGeometry(JW, H, JD), frame, [sd * (W / 2 + JW / 2), H / 2, 0])));
        root.add(prop3dPart(ctx, new THREE.BoxGeometry(W + JW * 2 + 0.08, 0.1, JD + 0.03), trim, [0, H + 0.05, 0]));
        // stage jacks: a foot plate and a diagonal brace behind each jamb
        [-1, 1].forEach(sd => {
          const x = sd * (W / 2 + JW / 2);
          root.add(prop3dPart(ctx, new THREE.BoxGeometry(0.1, 0.03, 0.6), brace, [x, 0.015, -0.27]));
          root.add(prop3dPart(ctx, new THREE.BoxGeometry(0.05, 1.25, 0.04), brace, [x, 0.6, -0.3], [0.42, 0, 0]));
        });
        // Leaf: pivot group on the hinge line, so opening = rotating the group (free edge swings upstage)
        const hinge = new THREE.Group();
        hinge.position.set(-W / 2, 0, -0.02);
        const LT = 0.045;
        const leaf = new THREE.Group();
        leaf.add(prop3dPart(ctx, new THREE.BoxGeometry(W - 0.01, H - 0.02, LT), leafC, [W / 2, H / 2, 0]));
        // raised panels on both faces (upper and lower)
        [1, -1].forEach(face => {
          [[1.45, 0.78], [0.55, 0.78]].forEach(([cy, ph]) =>
            leaf.add(prop3dPart(ctx, new THREE.BoxGeometry(W - 0.24, ph, 0.014), panel, [W / 2, cy, face * (LT / 2 + 0.007)])));
          leaf.add(prop3dPart(ctx, new THREE.SphereGeometry(0.035, 12, 8), '#e9b23a', [W - 0.1, 1.0, face * (LT / 2 + 0.035)]));
        });
        hinge.add(leaf);
        root.add(hinge);
        root.userData.hinge = hinge;
      }
      return root;
    }

    // three.js camera reproducing project3D: pivot (0, 0.85, 0), distance 14.5, focal 126·zoom·fit·14.5
    function syncProp3DCamera(ctx, box) {
      const { THREE, camera } = ctx;
      const dims = getStageHalfDims();
      const fitScale = Math.min(1.18, Math.max(0.68, 10.8 / Math.max(dims.width, dims.depth * 1.52)));
      const yaw = ((viewCam.yaw || 0) * Math.PI) / 180, pitch = ((viewCam.pitch ?? 24) * Math.PI) / 180;
      const a = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const pivot = new THREE.Vector3(0, 0.85, 0);
      camera.position.copy(pivot).addScaledVector(a, 14.5);
      camera.up.set(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
      camera.lookAt(pivot);
      const f = 126 * (viewCam.zoom || 1) * fitScale * 14.5;     // focal length in viewBox px
      const S = 4000;                                              // virtual square frame half-size
      const cx = 800 + (viewCam.panX || 0) + editorState.camPanX;
      const cy = 505 + (viewCam.panY || 0) + editorState.camPanY;
      camera.fov = (2 * Math.atan(S / f) * 180) / Math.PI;
      camera.aspect = 1;
      camera.setViewOffset(2 * S, 2 * S, box.x - (cx - S), box.y - (cy - S), box.w, box.h);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    }

    function buildProp3DSVG(prop, brightnessStyle) {
      const ctx = ensureProp3D();
      if (!ctx) return null;
      const kind = PROP3D_MODEL[prop.type];
      if (!ctx.models[kind]) ctx.models[kind] = buildProp3DModel(ctx, kind);
      const { halfD } = getStageHalfDims();
      const wx = prop.x, wz = prop.z * halfD, yaw = prop.yaw || 0;

      // Screen box: project the model's world bounding box through the stage camera
      const model = ctx.models[kind];
      model.position.set(wx, 0, wz);
      model.rotation.set(0, (-yaw * Math.PI) / 180, 0);
      const doorDeg = kind === 'door' ? Math.max(0, Math.min(100, Number(prop.doorOpen ?? 45))) : 0;
      if (model.userData.hinge) model.userData.hinge.rotation.y = (doorDeg * Math.PI) / 180;
      model.updateMatrixWorld(true);
      const bb = new ctx.THREE.Box3().setFromObject(model);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) {
        const p = project3D(X, Y, Z);
        x0 = Math.min(x0, p.screenX); y0 = Math.min(y0, p.screenY); x1 = Math.max(x1, p.screenX); y1 = Math.max(y1, p.screenY);
      }
      const pad = 6;
      const box = { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad) };
      box.w = Math.ceil(x1 + pad) - box.x; box.h = Math.ceil(y1 + pad) - box.y;
      if (box.w < 2 || box.h < 2 || box.w > 3000 || box.h > 3000) return null;

      // Render resolution follows the on-screen size of the SVG (crisp on HiDPI)
      const rect = document.getElementById('stage-svg')?.getBoundingClientRect();
      const k = Math.max(0.5, Math.min(3, ((rect?.width || 1600) / 1600) * (window.devicePixelRatio || 1)));
      const cacheKey = [kind, wx, wz, yaw, doorDeg, viewCam.yaw, viewCam.pitch, viewCam.zoom, viewCam.panX, viewCam.panY, editorState.camPanX, editorState.camPanY, halfD, k.toFixed(2)].join('|');
      const slot = `${prop.type}`;
      let url = ctx.cache[slot]?.key === cacheKey ? ctx.cache[slot].url : null;
      if (!url) {
        ctx.scene.add(model);
        syncProp3DCamera(ctx, box);
        ctx.renderer.setSize(Math.max(1, Math.round(box.w * k)), Math.max(1, Math.round(box.h * k)), false);
        ctx.renderer.render(ctx.scene, ctx.camera);
        url = ctx.renderer.domElement.toDataURL('image/png');
        ctx.scene.remove(model);
        ctx.cache[slot] = { key: cacheKey, url };
      }

      // Soft floor contact shadow under the footprint
      const fc = project3D(wx, 0, wz);
      const fx = project3D(wx + (bb.max.x - bb.min.x) / 2, 0, wz), fz = project3D(wx, 0, wz + (bb.max.z - bb.min.z) / 2);
      const rx = Math.max(Math.abs(fx.screenX - fc.screenX), Math.abs(fz.screenX - fc.screenX)) + 6;
      const ry = Math.max(4, Math.max(Math.abs(fz.screenY - fc.screenY), Math.abs(fx.screenY - fc.screenY)) + 3);
      const litUnder = isPracticalLitUnder(wx, wz, (bb.max.x - bb.min.x) / 2, (bb.max.z - bb.min.z) / 2);
      return `
        <g class="draggable-actor" data-actor="${prop.type}">
          ${litUnder ? '' : `<ellipse cx="${fc.screenX.toFixed(1)}" cy="${fc.screenY.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="rgba(0,0,0,0.22)" filter="url(#shadow-contact-umbra)" />`}
          <g ${brightnessStyle}><image href="${url}" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" /></g>
        </g>
      `;
    }

    function build2DPropSVG(prop, allObjs, state) {
      if (prop.type && prop.type.startsWith('practical')) {
        return buildPracticalPropSVG(prop);
      }
      const proj = stageToScreen(prop.x, prop.z);
      const isWhiteMode = (state.ambient ?? 100) >= 80;
      let maxHit = isWhiteMode ? 1 : 0;

      if (!isWhiteMode && Array.isArray(state.lights)) {
        state.lights.forEach(fix => {
          const res = evaluateFixtureHitOnObject(fix, prop, allObjs, state);
          if (res.hitFactor > maxHit) {
            maxHit = res.hitFactor;
          }
        });
      }

      const darkOverlayOp = isWhiteMode ? 0 : Math.max(0, Math.min(0.62, (1 - maxHit) * 0.58));
      const propBrightness = isWhiteMode ? 1.0 : Math.max(0.38, 1 - darkOverlayOp * 0.85);
      const brightnessStyle = !isWhiteMode ? `style="filter: brightness(${propBrightness.toFixed(2)});"` : '';
      if (PROPS_3D && PROP3D_MODEL[prop.type]) {
        const svg3d = buildProp3DSVG(prop, brightnessStyle);
        if (svg3d) return svg3d;
      }
      if (STACKED_PROPS_PROTO && STACK_PROP_MODEL[prop.type]) return buildStackedPropSVG(prop, STACK_PROP_MODEL[prop.type], brightnessStyle);

      if (prop.type === 'chairA' || prop.type === 'chairB') {
        return `
          <g class="draggable-actor" data-actor="${prop.type}" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            <ellipse cx="0" cy="2" rx="28" ry="7" fill="rgba(0,0,0,0.22)" filter="url(#shadow-contact-umbra)" />
            <g ${brightnessStyle}>
              <rect x="-24" y="-88" width="48" height="46" rx="3" fill="#8b5a36" stroke="#180e07" stroke-width="4.5" />
              <polygon points="-28,-42 28,-42 34,-30 -34,-30" fill="#a86f44" stroke="#180e07" stroke-width="4.5" />
              <rect x="-28" y="-30" width="8" height="32" fill="#5e371f" stroke="#180e07" stroke-width="3.5" />
              <rect x="20" y="-30" width="8" height="32" fill="#5e371f" stroke="#180e07" stroke-width="3.5" />
            </g>
          </g>
        `;
      } else if (prop.type === 'table') {
        return `
          <g class="draggable-actor" data-actor="table" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            <ellipse cx="0" cy="0" rx="84" ry="11" fill="rgba(0,0,0,0.22)" filter="url(#shadow-contact-umbra)" />
            <g ${brightnessStyle}>
              <polygon points="-85,-68 85,-68 102,-50 -102,-50" fill="#a86f44" stroke="#180e07" stroke-width="4.8" />
              <rect x="-98" y="-50" width="196" height="12" fill="#784b2a" stroke="#180e07" stroke-width="4.2" />
              <rect x="-82" y="-38" width="12" height="42" fill="#54331e" stroke="#180e07" stroke-width="4" />
              <rect x="70" y="-38" width="12" height="42" fill="#54331e" stroke="#180e07" stroke-width="4" />
            </g>
          </g>
        `;
      } else if (prop.type === 'door') {
        const openRatio = (prop.doorOpen ?? 45) / 100;
        const leafWidth = Math.max(18, 92 * (1 - openRatio * 0.68));
        const skewY = -openRatio * 18;
        return `
          <g class="draggable-actor" data-actor="door" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
            ${openRatio > 0.08 ? `<ellipse cx="12" cy="36" rx="${(68 + openRatio * 45).toFixed(1)}" ry="28" fill="rgba(253,230,138,${(openRatio * 0.42).toFixed(2)})" filter="url(#beam-fresnel)" />` : ''}
            <rect x="-56" y="-225" width="112" height="225" fill="#181310" stroke="#140b05" stroke-width="5" />
            <rect x="-46" y="-215" width="92" height="215" fill="#fde68a" opacity="${(openRatio * 0.75).toFixed(2)}" />
            <rect x="-56" y="-225" width="10" height="225" fill="#6b3e23" stroke="#140b05" stroke-width="4" />
            <rect x="46" y="-225" width="10" height="225" fill="#6b3e23" stroke="#140b05" stroke-width="4" />
            <rect x="-60" y="-233" width="120" height="12" fill="#8d5532" stroke="#140b05" stroke-width="4" />
            <g transform="translate(-46, -215) skewY(${skewY.toFixed(1)})">
              <rect x="0" y="0" width="${leafWidth.toFixed(1)}" height="215" fill="#8d5532" stroke="#140b05" stroke-width="4.5" />
              <circle cx="${Math.max(8, leafWidth - 12).toFixed(1)}" cy="105" r="5.5" fill="#fbbf24" stroke="#140b05" stroke-width="2.5" />
            </g>
          </g>
        `;
      }
      return `
        <g class="draggable-actor" data-actor="wall" transform="translate(${proj.screenX.toFixed(1)}, ${proj.screenY.toFixed(1)}) scale(${proj.scale.toFixed(3)})">
          <ellipse cx="0" cy="4" rx="28" ry="8" fill="rgba(0,0,0,0.36)" filter="url(#shadow-contact-umbra)" />
          <g ${brightnessStyle}>
            <polygon points="-14,-235 14,-235 14,0 -14,0" fill="#cbd5e1" stroke="#1e293b" stroke-width="4.5" />
            <polygon points="14,-235 28,-225 28,-10 14,0" fill="#94a3b8" stroke="#1e293b" stroke-width="4" />
            <rect x="-26" y="-8" width="64" height="10" rx="2" fill="#64748b" stroke="#1e293b" stroke-width="3.5" />
          </g>
        </g>
      `;
    }

    // ============================================================================
    // 5. ADVANCED TRACK (2D LIGHT PLOT & LUX HEATMAP) & 3D STAGE RENDERING
    // ============================================================================
    function setViewportDisplayMode(mode) {
      playTriggerSound('click');
      viewportDisplayMode = mode;
      ['3d', 'plot2d', 'heatmap'].forEach(m => {
        const btn = document.getElementById(`adv-vp-${m}`);
        if (btn) {
          btn.classList.toggle('bg-amber-300', viewportDisplayMode === m);
          btn.classList.toggle('bg-white', viewportDisplayMode !== m);
        }
      });
      document.getElementById('lux-meter-hud')?.classList.toggle('hidden', viewportDisplayMode !== 'heatmap');
      renderDioramaStage();
    }

    function openMagicSheetModal() {
      playTriggerSound('click');
      const modal = document.getElementById('magic-sheet-modal');
      const body = document.getElementById('magic-sheet-body');
      const sub = document.getElementById('magic-sheet-subtitle');
      if (!modal || !body) return;

      ensureLightsArray(stageState);
      const dims = getStageHalfDims(stageState);
      const slide = slides[currentSlideIdx];
      const groups = ensureConsoleGroups(stageState);
      if (sub) sub.textContent = `무대 규격 ${dims.width.toFixed(1)}m × ${dims.depth.toFixed(1)}m · 장표 #${currentSlideIdx + 1} [${slide?.title || ''}] · 총 ${stageState.lights.length}채널`;

      const typeNames = {
        ellipsoidal: '엘립소이드 (ERS)',
        fresnel: '프레넬 (Fresnel)',
        par: '파캔 (PAR64)',
        moving_spot: '무빙 프로파일',
        moving_wash: '무빙 워시',
        moving_beam: '무빙 빔',
        follow_spot: '팔로우 스팟',
        led_bar: 'LED 바 (6셀)'
      };

      const rowsHTML = stageState.lights.map((fix, idx) => {
        const coord = fix.coord || computeFixture3DStageSource(fix, stageState).coordCode;
        const grp = groups.find(g => g.id === fix.groupId);
        const targ = getFixtureTargetPos(fix, stageState);
        const extra = [];
        if (fix.gobo && fix.gobo !== 'none') extra.push(`고보:${fix.gobo}`);
        if (fix.prism > 1) extra.push(`${fix.prism}면프리즘`);
        if (fix.frost) extra.push('프로스트');
        if (fix.fxType && fix.fxType !== 'none') extra.push(`FX:${fix.fxType}`);

        return `
          <tr class="border-b border-stone-300 ${fix.on && !fix.muted ? 'bg-white' : 'bg-stone-100 text-stone-400'}">
            <td class="py-1.5 px-2 font-mono-tech font-black text-center">${idx + 1}</td>
            <td class="py-1.5 px-2 font-black">${escHtml(fix.name || `Ch.${idx + 1}`)}</td>
            <td class="py-1.5 px-2 font-bold">${typeNames[fix.type] || fix.type}</td>
            <td class="py-1.5 px-2 font-mono-tech font-black text-emerald-900">${coord}</td>
            <td class="py-1.5 px-2">
              <span class="inline-flex items-center gap-1 font-mono-tech font-bold">
                <span class="w-3 h-3 rounded-full border border-stone-900 inline-block" style="background:${fix.color || '#fde68a'}"></span>
                ${escHtml(fix.gelLabel || fix.color || 'R02')}
              </span>
            </td>
            <td class="py-1.5 px-2 font-mono-tech font-black text-right">${fix.on && !fix.muted ? `${fix.intensity ?? 90}%` : 'OFF'}</td>
            <td class="py-1.5 px-2 font-bold">${grp ? escHtml(grp.name.split('.')[0]) : '-'}</td>
            <td class="py-1.5 px-2 text-[10px] font-bold text-stone-700">${fix.areaCode ? `구역 ${fix.areaCode}` : targ.label} ${extra.length ? `(${extra.join(', ')})` : ''}</td>
          </tr>
        `;
      }).join('');

      body.innerHTML = `
        <div class="grid grid-cols-3 gap-3">
          <div class="p-3 rounded-2xl bg-amber-50 border-2 border-stone-900">
            <div class="text-[10px] font-bold text-stone-600">무대 및 에어리어 규격</div>
            <div class="text-sm font-black text-stone-950 mt-0.5">${dims.width.toFixed(1)}m × ${dims.depth.toFixed(1)}m (${getActiveAreaGridMode(stageState).toUpperCase()})</div>
          </div>
          <div class="p-3 rounded-2xl bg-sky-50 border-2 border-stone-900">
            <div class="text-[10px] font-bold text-stone-600">활성 조명 채널 / 주변광</div>
            <div class="text-sm font-black text-stone-950 mt-0.5">${stageState.lights.filter(isFixtureActive).length} / ${stageState.lights.length}ch · 주변광 ${stageState.ambient ?? 15}%</div>
          </div>
          <div class="p-3 rounded-2xl bg-emerald-50 border-2 border-stone-900">
            <div class="text-[10px] font-bold text-stone-600">장표 전환 페이드 큐</div>
            <div class="text-sm font-black text-stone-950 mt-0.5">Fade ${(Number(slide?.fadeTime) || 0).toFixed(1)}초 · 연무 ${stageState.haze ?? 35}%</div>
          </div>
        </div>
        <div class="rounded-2xl border-2 border-stone-900 overflow-hidden">
          <table class="w-full text-left border-collapse text-[11px]">
            <thead class="bg-stone-900 text-white font-black">
              <tr>
                <th class="py-2 px-2 text-center w-10">Ch</th>
                <th class="py-2 px-2">채널명</th>
                <th class="py-2 px-2">기종</th>
                <th class="py-2 px-2">배관 좌표</th>
                <th class="py-2 px-2">젤 필터</th>
                <th class="py-2 px-2 text-right">디머</th>
                <th class="py-2 px-2">그룹</th>
                <th class="py-2 px-2">조준 / 특수옵션</th>
              </tr>
            </thead>
            <tbody>${rowsHTML}</tbody>
          </table>
        </div>
      `;
      modal.classList.remove('hidden');
    }

    function closeMagicSheetModal() {
      document.getElementById('magic-sheet-modal')?.classList.add('hidden');
    }

    function evaluateFloorPointLuxAndKelvin(wx, wzNorm, state = stageState) {
      const dims = getStageHalfDims(state);
      const isWhiteMode = (state.ambient ?? 100) >= 80;
      let totalLux = isWhiteMode ? 620 : Math.round((state.ambient ?? 14) * 3.8);
      let weightedKelvinSum = totalLux * (isWhiteMode ? 5600 : 4200);

      const getApproxKelvin = (hex) => {
        const h = (hex || '').toLowerCase();
        if (h.includes('fde') || h.includes('fbbf') || h.includes('f59')) return 3200;
        if (h.includes('bae') || h.includes('38b') || h.includes('3b8') || h.includes('1d4')) return 7200;
        if (h.includes('fb7') || h.includes('f43') || h.includes('dc2')) return 2400;
        return 5600;
      };

      if (!isWhiteMode && Array.isArray(state.lights)) {
        state.lights.forEach(fix => {
          if (!isFixtureActive(fix)) return;
          const rt = getAnimatedFixtureRuntime(fix, state);
          const src3D = computeFixture3DStageSource(fix, state);
          const throwDist = Math.hypot(src3D.lx - src3D.fx, src3D.ly, (src3D.lz - src3D.fz) * dims.halfD);
          const distFactor = fix.areaCode ? 1.0 : Math.max(0.72, Math.min(1.42, throwDist / 4.4));
          const { rxM, rzM } = getFixtureBeamRadiiMeters(fix, distFactor, state);

          const dx = wx - rt.targX;
          const dz = (wzNorm - rt.targZ) * dims.halfD;
          const normD = Math.hypot(dx / Math.max(0.3, rxM), dz / Math.max(0.3, rzM * dims.halfD));
          if (normD < 1.35) {
            const falloff = Math.exp(-1.55 * normD * normD);
            const luxAdd = 480 * falloff * (rt.intensity / 100);
            totalLux += luxAdd;
            weightedKelvinSum += luxAdd * getApproxKelvin(rt.color);
          }
        });
      }

      if (!isWhiteMode && state.practicalLampOn) {
        const d = Math.hypot(wx - (state.lampX ?? -2.2), (wzNorm - (state.lampZ ?? -0.15)) * dims.halfD);
        if (d < 2.4) {
          const luxAdd = 260 * Math.exp(-d * d * 0.9);
          totalLux += luxAdd;
          weightedKelvinSum += luxAdd * 2700;
        }
      }
      if (!isWhiteMode && state.practicalLanternOn) {
        const d = Math.hypot(wx - (state.lanternX ?? (state.ax + 0.35)), (wzNorm - (state.lanternZ ?? (state.az + 0.05))) * dims.halfD);
        if (d < 2.0) {
          const luxAdd = 240 * Math.exp(-d * d * 1.1);
          totalLux += luxAdd;
          weightedKelvinSum += luxAdd * 2500;
        }
      }

      const avgKelvin = totalLux > 0 ? Math.round(weightedKelvinSum / totalLux) : 4500;
      return { lux: Math.round(totalLux), kelvin: avgKelvin };
    }

    function build3DLuxHeatmapSVG(state) {
      const dims = getStageHalfDims(state);
      const cols = 18;
      const rows = 11;
      const cellW = dims.width / cols;
      const cellD = dims.depth / rows;
      let html = '';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = -dims.halfW + c * cellW;
          const x1 = x0 + cellW;
          const z0 = -dims.halfD + r * cellD;
          const z1 = z0 + cellD;
          const cx = (x0 + x1) / 2;
          const czNorm = ((z0 + z1) / 2) / dims.halfD;

          const { lux } = evaluateFloorPointLuxAndKelvin(cx, czNorm, state);
          let fill = '#2563eb';
          if (lux >= 850) fill = '#ef4444';
          else if (lux >= 620) fill = '#f59e0b';
          else if (lux >= 260) fill = '#10b981';
          else if (lux >= 130) fill = '#06b6d4';

          const p0 = project3D(x0, 0.01, z0);
          const p1 = project3D(x1, 0.01, z0);
          const p2 = project3D(x1, 0.01, z1);
          const p3 = project3D(x0, 0.01, z1);
          const pc = project3D(cx, 0.02, (z0 + z1) / 2);

          html += `
            <polygon points="${p0.screenX.toFixed(1)},${p0.screenY.toFixed(1)} ${p1.screenX.toFixed(1)},${p1.screenY.toFixed(1)} ${p2.screenX.toFixed(1)},${p2.screenY.toFixed(1)} ${p3.screenX.toFixed(1)},${p3.screenY.toFixed(1)}"
              fill="${fill}" opacity="0.46" stroke="#18181b" stroke-width="0.6" />
          `;
          if (r % 2 === 1 && c % 2 === 1) {
            html += `<text x="${pc.screenX.toFixed(1)}" y="${pc.screenY.toFixed(1)}" fill="#ffffff" font-size="8.5" font-family="monospace" font-weight="900" text-anchor="middle">${lux}</text>`;
          }
        }
      }
      return html;
    }

    function build2DLightPlotSVG(s) {
      const dims = getStageHalfDims(s);
      const rig = ensureRigging(s);
      const boxX = 270;
      const boxY = 125;
      const boxW = 860;
      const boxH = 540;
      const scaleX = boxW / dims.width;
      const scaleZ = boxH / dims.depth;
      const uniScale = Math.min(scaleX, scaleZ);
      const stW = dims.width * uniScale;
      const stH = dims.depth * uniScale;
      const stX0 = boxX + (boxW - stW) / 2;
      const stY0 = boxY + (boxH - stH) / 2;
      const stCx = stX0 + stW / 2;
      const stCy = stY0 + stH / 2;

      const toPlot = (wx, wzNorm) => ({
        px: stCx + wx * uniScale,
        py: stCy + (wzNorm * dims.halfD) * uniScale
      });

      let gridHTML = '';
      for (let gx = 160; gx <= 1240; gx += 40) {
        gridHTML += `<line x1="${gx}" y1="75" x2="${gx}" y2="755" stroke="#e7e5e4" stroke-width="1" />`;
      }
      for (let gy = 80; gy <= 750; gy += 40) {
        gridHTML += `<line x1="150" y1="${gy}" x2="1250" y2="${gy}" stroke="#e7e5e4" stroke-width="1" />`;
      }

      const gridMode = getActiveAreaGridMode(s);
      const numCols = gridMode === '4x3' ? 4 : 3;
      let areaGridHTML = '';
      for (let c = 1; c < numCols; c++) {
        const ax = stX0 + (stW / numCols) * c;
        areaGridHTML += `<line x1="${ax.toFixed(1)}" y1="${stY0.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${(stY0 + stH).toFixed(1)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="5 5" />`;
      }
      for (let r = 1; r < 3; r++) {
        const ay = stY0 + (stH / 3) * r;
        areaGridHTML += `<line x1="${stX0.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(stX0 + stW).toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="5 5" />`;
      }
      getAreaZoneDefs(s).forEach(z => {
        const { fx, fz } = getAreaZoneWorldCenter(z, s);
        const zp = toPlot(fx, fz);
        areaGridHTML += `<text x="${zp.px.toFixed(1)}" y="${zp.py.toFixed(1)}" fill="#cbd5e1" font-size="13" font-family="monospace" font-weight="900" text-anchor="middle">${z.code}</text>`;
      });

      let pipesHTML = '';
      rig.battenRows.forEach(row => {
        const py = stCy + (row.z * dims.halfD) * uniScale;
        const isFoh = row.key.startsWith('FOH') || row.key === 'FL';
        pipesHTML += `
          <line x1="${(stX0 - 38).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(stX0 + stW + 38).toFixed(1)}" y2="${py.toFixed(1)}"
            stroke="${isFoh ? '#0284c7' : '#334155'}" stroke-width="2.6" ${isFoh ? 'stroke-dasharray="8 4"' : ''} />
          <text x="${(stX0 - 44).toFixed(1)}" y="${(py + 3.5).toFixed(1)}" fill="#1e293b" font-size="10" font-family="monospace" font-weight="900" text-anchor="end">${row.key}</text>
          <text x="${(stX0 + stW + 44).toFixed(1)}" y="${(py + 3.5).toFixed(1)}" fill="#64748b" font-size="9.5" font-family="monospace" font-weight="bold" text-anchor="start">${row.y}m</text>
        `;
      });

      ['SL', 'SR'].forEach(sideKey => {
        const bx = getSideBoomX(sideKey, s);
        const px = stCx + bx * uniScale + (sideKey === 'SL' ? -18 : 18);
        pipesHTML += `
          <line x1="${px.toFixed(1)}" y1="${(stY0 + 18).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(stY0 + stH - 18).toFixed(1)}" stroke="#475569" stroke-width="3" />
          <text x="${px.toFixed(1)}" y="${(stY0 + 10).toFixed(1)}" fill="#1e293b" font-size="10" font-family="monospace" font-weight="900" text-anchor="middle">${sideKey} Boom</text>
        `;
      });

      const pA = toPlot(s.ax, s.az);
      const pB = toPlot(s.bx, s.bz);
      let actorsPlanHTML = `
        <circle cx="${pA.px.toFixed(1)}" cy="${pA.py.toFixed(1)}" r="15" fill="${s.aCoat || '#e11d48'}" stroke="#18181b" stroke-width="2.4" />
        <text x="${pA.px.toFixed(1)}" y="${(pA.py + 4).toFixed(1)}" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle">A</text>
        <circle cx="${pB.px.toFixed(1)}" cy="${pB.py.toFixed(1)}" r="15" fill="${s.bCoat || '#0284c7'}" stroke="#18181b" stroke-width="2.4" />
        <text x="${pB.px.toFixed(1)}" y="${(pB.py + 4).toFixed(1)}" fill="#ffffff" font-size="11" font-weight="900" text-anchor="middle">B</text>
      `;
      (s.extraPawns || []).forEach(p => {
        const pp = toPlot(p.x, p.z);
        actorsPlanHTML += `
          <circle cx="${pp.px.toFixed(1)}" cy="${pp.py.toFixed(1)}" r="13" fill="${p.coat || '#eab308'}" stroke="#18181b" stroke-width="2.2" />
          <text x="${pp.px.toFixed(1)}" y="${(pp.py + 4).toFixed(1)}" fill="#ffffff" font-size="10" font-weight="900" text-anchor="middle">${escapePawnLabelText(getPawnShortTag(p.name))}</text>
        `;
      });
      if (s.tableOn) {
        const tp = toPlot(s.tableX ?? 0, s.tableZ ?? 0.32);
        actorsPlanHTML += `<rect x="${(tp.px - 34).toFixed(1)}" y="${(tp.py - 16).toFixed(1)}" width="68" height="32" rx="4" fill="#d97706" opacity="0.55" stroke="#18181b" stroke-width="2" />`;
      }

      let fixturesPlanHTML = '';
      (s.lights || []).forEach((fix, idx) => {
        const src3D = computeFixture3DStageSource(fix, s);
        const rt = getAnimatedFixtureRuntime(fix, s);
        const sp = toPlot(src3D.lx, src3D.lz);
        const fp = toPlot(rt.targX, rt.targZ);
        const isAct = isFixtureActive(fix);
        const isSel = idx === selectedLightIdx;
        const col = fix.color || '#fde68a';
        const ang = Math.atan2(fp.py - sp.py, fp.px - sp.px) * (180 / Math.PI) - 90;

        let symbolShape = `<rect x="-9" y="-9" width="18" height="18" rx="3" fill="${col}" stroke="#18181b" stroke-width="2" />`;
        if (fix.type === 'ellipsoidal') {
          symbolShape = `<polygon points="-7,-12 7,-12 10,12 -10,12" fill="${col}" stroke="#18181b" stroke-width="2" />`;
        } else if (fix.type === 'par') {
          symbolShape = `<ellipse cx="0" cy="0" rx="8" ry="12" fill="${col}" stroke="#18181b" stroke-width="2" />`;
        } else if (isMovingFixture(fix)) {
          symbolShape = `<rect x="-11" y="-11" width="22" height="22" rx="4" fill="#e0e7ff" stroke="#18181b" stroke-width="2" /><circle cx="0" cy="0" r="7" fill="${col}" stroke="#18181b" stroke-width="1.6" />`;
        } else if (fix.type === 'follow_spot') {
          symbolShape = `<rect x="-6" y="-15" width="12" height="30" rx="3" fill="${col}" stroke="#18181b" stroke-width="2.2" />`;
        } else if (fix.type === 'led_bar') {
          symbolShape = `<rect x="-26" y="-5" width="52" height="10" rx="2" fill="${col}" stroke="#18181b" stroke-width="2" />`;
        }

        const gelShort = (fix.gelLabel || '').split(' ')[0] || 'GEL';
        fixturesPlanHTML += `
          <g opacity="${isAct ? '1' : '0.35'}">
            ${isAct ? `
              <line x1="${sp.px.toFixed(1)}" y1="${sp.py.toFixed(1)}" x2="${fp.px.toFixed(1)}" y2="${fp.py.toFixed(1)}"
                stroke="${col === '#ffffff' ? '#64748b' : col}" stroke-width="1.8" stroke-dasharray="4 3" />
              <circle cx="${fp.px.toFixed(1)}" cy="${fp.py.toFixed(1)}" r="22" fill="${col}" opacity="0.22" stroke="${col === '#ffffff' ? '#94a3b8' : col}" stroke-width="1.2" />
            ` : ''}
            <g class="draggable-fixture" data-fix-idx="${idx}" transform="translate(${sp.px.toFixed(1)}, ${sp.py.toFixed(1)})" style="pointer-events: all;">
              ${isSel ? `<circle cx="0" cy="0" r="19" fill="none" stroke="#eab308" stroke-width="2.8" />` : ''}
              <g transform="rotate(${ang.toFixed(1)})">${symbolShape}</g>
              <rect x="-15" y="-24" width="30" height="12" rx="3" fill="#18181b" />
              <text x="0" y="-15.5" fill="#fde047" font-size="8.5" font-family="monospace" font-weight="900" text-anchor="middle">${idx + 1}</text>
              <text x="0" y="21" fill="#1e293b" font-size="8" font-family="monospace" font-weight="900" text-anchor="middle">${gelShort}</text>
            </g>
          </g>
        `;
      });

      return `
        <rect x="0" y="0" width="1600" height="900" fill="#faf8f3" />
        ${gridHTML}
        <rect x="150" y="75" width="1100" height="680" rx="12" fill="#ffffff" stroke="#18181b" stroke-width="3.5" />
        <rect x="${stX0.toFixed(1)}" y="${stY0.toFixed(1)}" width="${stW.toFixed(1)}" height="${stH.toFixed(1)}" fill="#fefce8" stroke="#18181b" stroke-width="3" />
        <line x1="${stCx.toFixed(1)}" y1="85" x2="${stCx.toFixed(1)}" y2="745" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="10 4 2 4" />
        <text x="${(stCx + 6).toFixed(1)}" y="98" fill="#dc2626" font-size="10" font-family="monospace" font-weight="900">CL (중심선)</text>
        <line x1="${(stX0 - 45).toFixed(1)}" y1="${(stY0 + stH).toFixed(1)}" x2="${(stX0 + stW + 45).toFixed(1)}" y2="${(stY0 + stH).toFixed(1)}" stroke="#18181b" stroke-width="4" />
        <text x="${(stX0 + stW + 50).toFixed(1)}" y="${(stY0 + stH + 4).toFixed(1)}" fill="#18181b" font-size="10" font-family="monospace" font-weight="900">PL (프로시니엄 라인)</text>

        ${areaGridHTML}
        ${pipesHTML}
        ${actorsPlanHTML}
        ${fixturesPlanHTML}

        <g transform="translate(970, 675)">
          <rect x="0" y="0" width="265" height="68" rx="6" fill="#fffbeb" stroke="#18181b" stroke-width="2.2" />
          <text x="12" y="20" fill="#18181b" font-size="11.5" font-weight="900">📐 2D 조명 플롯 (LIGHT PLOT)</text>
          <text x="12" y="38" fill="#44403c" font-size="10" font-family="monospace" font-weight="bold">규격: ${dims.width.toFixed(1)}m × ${dims.depth.toFixed(1)}m (${gridMode.toUpperCase()})</text>
          <text x="12" y="55" fill="#047857" font-size="10" font-family="monospace" font-weight="bold">채널: ${(s.lights || []).length}ch · 장표 #${currentSlideIdx + 1}</text>
        </g>
      `;
    }

    function build3DAudienceAndStageBoxSVG(isWhiteMode) {
      const dims = getStageHalfDims();
      const { halfW, halfD } = dims;
      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const cosY = Math.cos(yawRad);

      const cUL = project3D(-halfW, 0, -halfD);
      const cUR = project3D(halfW, 0, -halfD);
      const cDR = project3D(halfW, 0, halfD);
      const cDL = project3D(-halfW, 0, halfD);

      const bUL = project3D(-halfW, -0.68, -halfD);
      const bUR = project3D(halfW, -0.68, -halfD);
      const bDR = project3D(halfW, -0.68, halfD);
      const bDL = project3D(-halfW, -0.68, halfD);

      let audienceHTML = '';
      const seatRows = [
        { z: halfD + 0.70, y: -0.68 },
        { z: halfD + 1.50, y: -0.56 },
        { z: halfD + 2.30, y: -0.44 }
      ];

      const audFL = project3D(-(halfW + 0.4), -0.68, halfD + 0.05);
      const audFR = project3D(halfW + 0.4, -0.68, halfD + 0.05);
      const audBR = project3D(halfW + 0.6, -0.42, halfD + 2.75);
      const audBL = project3D(-(halfW + 0.6), -0.42, halfD + 2.75);

      const audFill = isWhiteMode ? '#f3efe6' : '#11141d';
      const audStroke = isWhiteMode ? '#a8a29e' : '#334155';
      audienceHTML += `
        <polygon points="${audFL.screenX.toFixed(1)},${audFL.screenY.toFixed(1)} ${audFR.screenX.toFixed(1)},${audFR.screenY.toFixed(1)} ${audBR.screenX.toFixed(1)},${audBR.screenY.toFixed(1)} ${audBL.screenX.toFixed(1)},${audBL.screenY.toFixed(1)}"
          fill="${audFill}" stroke="${audStroke}" stroke-width="2" />
      `;

      seatRows.forEach((row) => {
        for (let sx = -(halfW - 0.6); sx <= halfW - 0.6; sx += 0.95) {
          const sp = project3D(sx, row.y, row.z);
          if (sp.screenY > 1050 || sp.screenY < -100) continue;
          const sw = 44 * sp.scale;
          const sh = 32 * sp.scale;
          const seatCol = isWhiteMode ? '#e11d48' : '#7f1d1d';
          const seatBackCol = isWhiteMode ? '#be123c' : '#991b1b';
          audienceHTML += `
            <g transform="translate(${sp.screenX.toFixed(1)}, ${sp.screenY.toFixed(1)})" opacity="${cosY < 0.25 ? '0.95' : '0.45'}">
              <rect x="${(-sw / 2).toFixed(1)}" y="${(-sh).toFixed(1)}" width="${sw.toFixed(1)}" height="${(sh * 0.72).toFixed(1)}" rx="${(4 * sp.scale).toFixed(1)}" fill="${seatBackCol}" stroke="#231f20" stroke-width="1.8" />
              <rect x="${(-sw / 2 - 2).toFixed(1)}" y="${(-sh * 0.35).toFixed(1)}" width="${(sw + 4).toFixed(1)}" height="${(sh * 0.35).toFixed(1)}" rx="${(3 * sp.scale).toFixed(1)}" fill="${seatCol}" stroke="#231f20" stroke-width="1.8" />
            </g>
          `;
        }
      });

      let planksHTML = '';
      const plankStep = dims.width / 12;
      for (let px = -halfW + plankStep; px < halfW; px += plankStep) {
        const pTop = project3D(px, 0, -halfD);
        const pBot = project3D(px, 0, halfD);
        planksHTML += `<line x1="${pTop.screenX.toFixed(1)}" y1="${pTop.screenY.toFixed(1)}" x2="${pBot.screenX.toFixed(1)}" y2="${pBot.screenY.toFixed(1)}" />`;
      }

      const gridMode = getActiveAreaGridMode();
      const numCols = gridMode === '4x3' ? 4 : 3;
      const zUpL = project3D(-halfW, 0, -halfD * 0.333), zUpR = project3D(halfW, 0, -halfD * 0.333);
      const zDnL = project3D(-halfW, 0, halfD * 0.333), zDnR = project3D(halfW, 0, halfD * 0.333);

      let colLinesHTML = '';
      for (let c = 1; c < numCols; c++) {
        const cx = -halfW + (dims.width / numCols) * c;
        const pTop = project3D(cx, 0, -halfD);
        const pBot = project3D(cx, 0, halfD);
        colLinesHTML += `<line x1="${pTop.screenX.toFixed(1)}" y1="${pTop.screenY.toFixed(1)}" x2="${pBot.screenX.toFixed(1)}" y2="${pBot.screenY.toFixed(1)}" stroke="#fffbeb" stroke-width="1.3" stroke-dasharray="6 8" opacity="0.6" />`;
      }

      // Clickable Area Zone Labels on Stage Floor (v11.0 Phase 1)
      let zoneLabelsHTML = '';
      const hasAreaLights = Array.isArray(stageState.lights) && stageState.lights.some(f => f.areaCode);
      if (hasAreaLights || stageState.showBeamGuide) {
        getAreaZoneDefs().forEach(z => {
          const { fx, fz } = getAreaZoneWorldCenter(z);
          const zp = project3D(fx, 0.02, fz * halfD);
          const isLit = (stageState.lights || []).some(f => f.areaCode === z.code && isFixtureActive(f));
          zoneLabelsHTML += `
            <g class="clickable-area-zone" data-zone-code="${z.code}" transform="translate(${zp.screenX.toFixed(1)}, ${zp.screenY.toFixed(1)})" style="pointer-events: all;">
              <title>클릭: [${z.label} · ${z.code}] 구역 조명 ON/OFF 토글</title>
              <rect x="-24" y="-11" width="48" height="17" rx="5" fill="${isLit ? 'rgba(253,224,71,0.28)' : 'rgba(15,23,42,0.38)'}" stroke="${isLit ? '#fde047' : 'rgba(255,255,255,0.28)'}" stroke-width="1" />
              <text x="0" y="1" fill="${isLit ? '#fef08a' : '#fffbeb'}" font-size="9.5" font-family="monospace" font-weight="900" text-anchor="middle">${z.code}</text>
            </g>
          `;
        });
      }

      const lblUp = project3D(halfW - 0.32, 0.05, -halfD * 0.667);
      const lblMid = project3D(halfW - 0.32, 0.05, 0);
      const lblDn = project3D(halfW - 0.32, 0.05, halfD * 0.667);

      const floorPolyPts = `${cUL.screenX.toFixed(1)},${cUL.screenY.toFixed(1)} ${cUR.screenX.toFixed(1)},${cUR.screenY.toFixed(1)} ${cDR.screenX.toFixed(1)},${cDR.screenY.toFixed(1)} ${cDL.screenX.toFixed(1)},${cDL.screenY.toFixed(1)}`;
      // Floor theme: wood (default) · watercolor warm paper · blackbox matte
      const themeKey = stageState.backdrop?.floorTheme || 'wood';
      const floorTheme = themeKey === 'watercolor'
        ? { fill: 'url(#floorWatercolorGrad)', lineColor: '#8b6b4a', lineOpacity: 0.22, lineWidth: 1.2, crossLines: true, paperGrain: true }
        : themeKey === 'blackbox'
          ? { fill: 'url(#floorBlackboxGrad)', lineColor: '#0a0a0c', lineOpacity: 0.45, lineWidth: 1.6, crossLines: false, paperGrain: false }
          : { fill: 'url(#stageFloorGrad)', lineColor: '#27150b', lineOpacity: 0.32, lineWidth: 2.2, crossLines: false, paperGrain: false };
      document.getElementById('stage-floor-darkness')?.setAttribute('points', floorPolyPts);
      document.getElementById('stage-floor-clip-poly')?.setAttribute('points', floorPolyPts);

      return `
        ${audienceHTML}
        <polygon points="${cDL.screenX.toFixed(1)},${cDL.screenY.toFixed(1)} ${cDR.screenX.toFixed(1)},${cDR.screenY.toFixed(1)} ${bDR.screenX.toFixed(1)},${bDR.screenY.toFixed(1)} ${bDL.screenX.toFixed(1)},${bDL.screenY.toFixed(1)}" fill="url(#stageFrontLipGrad)" stroke="#231f20" stroke-width="3.5" />
        <polygon points="${cUL.screenX.toFixed(1)},${cUL.screenY.toFixed(1)} ${cUR.screenX.toFixed(1)},${cUR.screenY.toFixed(1)} ${bUR.screenX.toFixed(1)},${bUR.screenY.toFixed(1)} ${bUL.screenX.toFixed(1)},${bUL.screenY.toFixed(1)}" fill="#4a2b17" stroke="#231f20" stroke-width="3.5" />
        <polygon points="${cUL.screenX.toFixed(1)},${cUL.screenY.toFixed(1)} ${cDL.screenX.toFixed(1)},${cDL.screenY.toFixed(1)} ${bDL.screenX.toFixed(1)},${bDL.screenY.toFixed(1)} ${bUL.screenX.toFixed(1)},${bUL.screenY.toFixed(1)}" fill="#57341d" stroke="#231f20" stroke-width="3.5" />
        <polygon points="${cUR.screenX.toFixed(1)},${cUR.screenY.toFixed(1)} ${cDR.screenX.toFixed(1)},${cDR.screenY.toFixed(1)} ${bDR.screenX.toFixed(1)},${bDR.screenY.toFixed(1)} ${bUR.screenX.toFixed(1)},${bUR.screenY.toFixed(1)}" fill="#57341d" stroke="#231f20" stroke-width="3.5" />

        ${buildStageDecorDefsSVG()}
        <polygon points="${floorPolyPts}" fill="${floorTheme.fill}" stroke="#231f20" stroke-width="4.5" />
        ${floorTheme.paperGrain ? `<polygon points="${floorPolyPts}" fill="url(#floorWatercolorBloom)" opacity="0.55" pointer-events="none" />` : ''}
        <g opacity="${floorTheme.lineOpacity}" stroke="${floorTheme.lineColor}" stroke-width="${floorTheme.lineWidth}">${planksHTML}${floorTheme.crossLines ? buildFloorCrossLinesSVG() : ''}</g>
        ${isCaptureCleanView() ? '' : `<g opacity="0.72">
          <line x1="${zUpL.screenX.toFixed(1)}" y1="${zUpL.screenY.toFixed(1)}" x2="${zUpR.screenX.toFixed(1)}" y2="${zUpR.screenY.toFixed(1)}" stroke="#fffbeb" stroke-width="1.5" stroke-dasharray="8 8" />
          <line x1="${zDnL.screenX.toFixed(1)}" y1="${zDnL.screenY.toFixed(1)}" x2="${zDnR.screenX.toFixed(1)}" y2="${zDnR.screenY.toFixed(1)}" stroke="#fffbeb" stroke-width="1.5" stroke-dasharray="8 8" />
          ${colLinesHTML}
          ${zoneLabelsHTML}
          <text x="${lblUp.screenX.toFixed(1)}" y="${lblUp.screenY.toFixed(1)}" fill="#fffbeb" font-size="11.5" font-weight="900" text-anchor="end">뒷무대(U)</text>
          <text x="${lblMid.screenX.toFixed(1)}" y="${lblMid.screenY.toFixed(1)}" fill="#fffbeb" font-size="11.5" font-weight="900" text-anchor="end">중무대(C)</text>
          <text x="${lblDn.screenX.toFixed(1)}" y="${lblDn.screenY.toFixed(1)}" fill="#fffbeb" font-size="11.5" font-weight="900" text-anchor="end">앞무대(D)</text>
        </g>`}
      `;
    }

    // Gradients for the floor themes + the die-cut sticker outline filter (emitted once per frame)
    function buildStageDecorDefsSVG() {
      return `
        <defs>
          <linearGradient id="floorWatercolorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#dfceb5" />
            <stop offset="100%" stop-color="#efe5d4" />
          </linearGradient>
          <radialGradient id="floorWatercolorBloom" cx="50%" cy="55%" r="65%">
            <stop offset="0%" stop-color="#f7efe1" stop-opacity="0.9" />
            <stop offset="70%" stop-color="#e8d6bb" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#cdb390" stop-opacity="0.5" />
          </radialGradient>
          <linearGradient id="floorBlackboxGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1d21" />
            <stop offset="100%" stop-color="#2c2b2f" />
          </linearGradient>
          <filter id="prop-sticker-outline" x="-15%" y="-15%" width="130%" height="130%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="dilated" />
            <feFlood flood-color="#fffdf8" flood-opacity="1" result="white" />
            <feComposite in="white" in2="dilated" operator="in" result="rim" />
            <feGaussianBlur in="dilated" stdDeviation="1.6" result="shadowBlur" />
            <feOffset in="shadowBlur" dx="1.4" dy="2.2" result="shadowOff" />
            <feFlood flood-color="#231f20" flood-opacity="0.35" result="shadowCol" />
            <feComposite in="shadowCol" in2="shadowOff" operator="in" result="dropShadow" />
            <feMerge>
              <feMergeNode in="dropShadow" />
              <feMergeNode in="rim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <!-- Back of a 3D sticker panel: warm birch plywood (vertical grain) in the board's silhouette + ink edge -->
          <filter id="prop-plywood-back" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
            <feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="grown" />
            <feFlood flood-color="#231f20" result="ink" />
            <feComposite in="ink" in2="grown" operator="in" result="edge" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.02" numOctaves="2" seed="7" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.48  0 0 0 0 0.3  0 0 0 0 0.14  0 0 0 0.5 -0.08" result="grainInk" />
            <feFlood flood-color="#c99763" result="birch" />
            <feComposite in="grainInk" in2="birch" operator="over" result="boardTex" />
            <feComposite in="boardTex" in2="SourceAlpha" operator="in" result="board" />
            <feMerge>
              <feMergeNode in="edge" />
              <feMergeNode in="board" />
            </feMerge>
          </filter>
        </defs>
      `;
    }

    // Faint brown cross-grid for the watercolor paper floor (0.9 m squares)
    function buildFloorCrossLinesSVG() {
      const { halfW, halfD } = getStageHalfDims();
      let out = '';
      for (let z = -halfD + 0.9; z < halfD; z += 0.9) {
        const a = project3D(-halfW, 0, z), b = project3D(halfW, 0, z);
        out += `<line x1="${a.screenX.toFixed(1)}" y1="${a.screenY.toFixed(1)}" x2="${b.screenX.toFixed(1)}" y2="${b.screenY.toFixed(1)}" />`;
      }
      return out;
    }

    function getActiveBackdropAsset(s = stageState) {
      const id = s?.backdrop?.assetId;
      const a = id ? globalPropLibrary[id] : null;
      return a && a.kind === 'backdrop' ? a : null;
    }

    function build3DProsceniumSideWallsSVG(isWhiteMode, darkRatio, leftWallShadows, rightWallShadows) {
      const { halfW, halfD } = getStageHalfDims();
      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const sinY = Math.sin(yawRad);
      const leftOpacity = sinY < -0.25 ? 0.12 : 1.0;
      const rightOpacity = sinY > 0.25 ? 0.12 : 1.0;

      const lBL = project3D(-halfW, 0, -halfD);
      const lFL = project3D(-halfW, 0, halfD);
      const lFT = project3D(-halfW, 3.5, halfD);
      const lBT = project3D(-halfW, 3.5, -halfD);

      const rBR = project3D(halfW, 0, -halfD);
      const rFR = project3D(halfW, 0, halfD);
      const rFT = project3D(halfW, 3.5, halfD);
      const rBT = project3D(halfW, 3.5, -halfD);

      const leftPts = `${lBT.screenX.toFixed(1)},${lBT.screenY.toFixed(1)} ${lFT.screenX.toFixed(1)},${lFT.screenY.toFixed(1)} ${lFL.screenX.toFixed(1)},${lFL.screenY.toFixed(1)} ${lBL.screenX.toFixed(1)},${lBL.screenY.toFixed(1)}`;
      const rightPts = `${rFT.screenX.toFixed(1)},${rFT.screenY.toFixed(1)} ${rBT.screenX.toFixed(1)},${rBT.screenY.toFixed(1)} ${rBR.screenX.toFixed(1)},${rBR.screenY.toFixed(1)} ${rFR.screenX.toFixed(1)},${rFR.screenY.toFixed(1)}`;

      const wallBaseFill = isWhiteMode ? '#f7f4ec' : '#1e2430';
      // Side walls pick up the backdrop's edge colour so the watercolor set doesn't sit in a grey box
      const bdAsset = getActiveBackdropAsset();
      const wallTint = (bdAsset?.tintColor && stageState.backdrop?.sideWallTint !== false) ? bdAsset.tintColor : null;
      const tintHTML = (pts) => wallTint ? `<polygon points="${pts}" fill="${wallTint}" opacity="${isWhiteMode ? 0.55 : 0.4}" />` : '';

      return `
        <g opacity="${leftOpacity}">
          <clipPath id="clip-prosc-left"><polygon points="${leftPts}" /></clipPath>
          <g clip-path="url(#clip-prosc-left)">
            <polygon points="${leftPts}" fill="${wallBaseFill}" />
            ${tintHTML(leftPts)}
            <polygon points="${leftPts}" fill="#080706" opacity="${(darkRatio * 0.48).toFixed(2)}" />
            ${leftWallShadows}
          </g>
          <polygon points="${leftPts}" fill="none" stroke="#231f20" stroke-width="3.2" />
        </g>
        <g opacity="${rightOpacity}">
          <clipPath id="clip-prosc-right"><polygon points="${rightPts}" /></clipPath>
          <g clip-path="url(#clip-prosc-right)">
            <polygon points="${rightPts}" fill="${wallBaseFill}" />
            ${tintHTML(rightPts)}
            <polygon points="${rightPts}" fill="#080706" opacity="${(darkRatio * 0.48).toFixed(2)}" />
            ${rightWallShadows}
          </g>
          <polygon points="${rightPts}" fill="none" stroke="#231f20" stroke-width="3.2" />
        </g>
      `;
    }

    function build3DProsceniumArchSVG(isWhiteMode) {
      const { halfW, halfD } = getStageHalfDims();
      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const cosY = Math.cos(yawRad);
      if (cosY < 0.25) return '';

      const pBL = project3D(-halfW, 0, halfD);
      const pBR = project3D(halfW, 0, halfD);
      const pTR = project3D(halfW, 3.5, halfD);
      const pTL = project3D(-halfW, 3.5, halfD);

      const oBL = project3D(-(halfW + 0.45), -0.68, halfD + 0.04);
      const oBR = project3D(halfW + 0.45, -0.68, halfD + 0.04);
      const oTR = project3D(halfW + 0.45, 3.88, halfD + 0.04);
      const oTL = project3D(-(halfW + 0.45), 3.88, halfD + 0.04);

      const archFill = isWhiteMode ? '#451a1a' : '#181014';

      return `
        <g opacity="0.92">
          <polygon points="${oBL.screenX.toFixed(1)},${oBL.screenY.toFixed(1)} ${pBL.screenX.toFixed(1)},${pBL.screenY.toFixed(1)} ${pTL.screenX.toFixed(1)},${pTL.screenY.toFixed(1)} ${oTL.screenX.toFixed(1)},${oTL.screenY.toFixed(1)}" fill="${archFill}" stroke="#231f20" stroke-width="3.5" />
          <polygon points="${pBR.screenX.toFixed(1)},${pBR.screenY.toFixed(1)} ${oBR.screenX.toFixed(1)},${oBR.screenY.toFixed(1)} ${oTR.screenX.toFixed(1)},${oTR.screenY.toFixed(1)} ${pTR.screenX.toFixed(1)},${pTR.screenY.toFixed(1)}" fill="${archFill}" stroke="#231f20" stroke-width="3.5" />
          <polygon points="${oTL.screenX.toFixed(1)},${oTL.screenY.toFixed(1)} ${oTR.screenX.toFixed(1)},${oTR.screenY.toFixed(1)} ${pTR.screenX.toFixed(1)},${pTR.screenY.toFixed(1)} ${pTL.screenX.toFixed(1)},${pTL.screenY.toFixed(1)}" fill="${archFill}" stroke="#231f20" stroke-width="3.5" />
          <line x1="${pTL.screenX.toFixed(1)}" y1="${pTL.screenY.toFixed(1)}" x2="${pTR.screenX.toFixed(1)}" y2="${pTR.screenY.toFixed(1)}" stroke="#d97706" stroke-width="4" />
        </g>
      `;
    }

    function build3DBackdropWallSVG(s, darkRatio, wallShadowsMarkup) {
      const { halfW, halfD } = getStageHalfDims(s);
      const yawRad = ((viewCam.yaw || 0) * Math.PI) / 180;
      const cosY = Math.cos(yawRad);
      const isBacksideView = cosY < 0.05;
      const wallOpacity = isBacksideView ? 0.15 : 1.0;

      const tl = project3D(-halfW, 3.5, -halfD);
      const tr = project3D(halfW, 3.5, -halfD);
      const br = project3D(halfW, 0, -halfD);
      const bl = project3D(-halfW, 0, -halfD);

      const minX = Math.min(tl.screenX, tr.screenX, bl.screenX, br.screenX);
      const maxX = Math.max(tl.screenX, tr.screenX, bl.screenX, br.screenX);
      const minY = Math.min(tl.screenY, tr.screenY);
      const maxY = Math.max(bl.screenY, br.screenY);
      const w = Math.max(20, maxX - minX);
      const h = Math.max(20, maxY - minY);

      const polyPts = `${tl.screenX.toFixed(1)},${tl.screenY.toFixed(1)} ${tr.screenX.toFixed(1)},${tr.screenY.toFixed(1)} ${br.screenX.toFixed(1)},${br.screenY.toFixed(1)} ${bl.screenX.toFixed(1)},${bl.screenY.toFixed(1)}`;
      const bgFill = s.bgPreset === 'noirAlley' ? '#1e293b'
        : s.bgPreset === 'crimsonCurtain' ? '#7f1d1d'
        : s.bgPreset === 'trumanSky' ? '#bae6fd'
        : s.bgPreset === 'mistForest' ? '#e2e8f0'
        : '#ffffff';

      const bdAsset = getActiveBackdropAsset(s);
      const bdReact = bdAsset ? (s.backdrop?.lightReact ?? 0.85) : 0;

      if (s.cycOn) {
        document.getElementById('cyc-stop-top')?.setAttribute('stop-color', s.cycTopColor || '#1e1b4b');
        document.getElementById('cyc-stop-bot')?.setAttribute('stop-color', s.cycBotColor || '#f43f5e');
      }

      return `
        <g opacity="${wallOpacity}">
          <clipPath id="backdrop-3d-clip"><polygon points="${polyPts}" /></clipPath>
          <g clip-path="url(#backdrop-3d-clip)">
            <polygon points="${polyPts}" fill="${bgFill}" />
            ${(!s.bgCustomUrl && Math.abs(viewCam.yaw || 0) < 25 && Math.abs((viewCam.pitch ?? 24) - 24) < 12)
              ? buildBackdropPresetSVG(s.bgPreset || 'whiteCanvas', minX, minY, w, h)
              : ''}
            ${s.bgCustomUrl ? `<image href="${s.bgCustomUrl}" x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid slice" />` : ''}
            ${bdAsset ? buildBackdropImageStripsSVG(s, bdAsset, tl, tr, br, bl, isBacksideView) : ''}
            <polygon points="${polyPts}" fill="#080706" opacity="${(darkRatio * 0.78 * (bdAsset ? 1 - bdReact * 0.75 : 1)).toFixed(2)}" />
            ${s.cycOn ? `<polygon points="${polyPts}" fill="url(#cycWashGrad)" opacity="${((s.cycIntensity ?? 85) / 100).toFixed(2)}" style="mix-blend-mode: hard-light;" />` : ''}
            ${wallShadowsMarkup}
          </g>
          <polygon points="${polyPts}" fill="none" stroke="#231f20" stroke-width="${isBacksideView ? '2.5' : '4'}" ${isBacksideView ? 'stroke-dasharray="10 8"' : ''} />
          <line x1="${tl.screenX.toFixed(1)}" y1="${tl.screenY.toFixed(1)}" x2="${tr.screenX.toFixed(1)}" y2="${tr.screenY.toFixed(1)}" stroke="#8b5a36" stroke-width="10" stroke-linecap="round" />
        </g>
      `;
    }

    // ---------------------------------------------------------------------------------
    // WATERCOLOR BACKDROP — perspective-mapped onto the back wall in 16 vertical strips.
    // Each strip gets its own affine matrix (image → projected wall quad) and a clip polygon
    // widened by 0.7 px so neighbouring strips never show a hairline gap.
    // ---------------------------------------------------------------------------------
    const BACKDROP_STRIPS = 16;
    const BACKDROP_WALL_H = 3.5;

    const parseCssColor = (c) => {
      if (!c) return null;
      const m = String(c).match(/^#([0-9a-f]{6})$/i);
      if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
      const r = String(c).match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
      return r ? [Number(r[1]), Number(r[2]), Number(r[3])] : null;
    };

    // Intensity-weighted colour of the active lights (what the cyc/backdrop is bathed in)
    function getStageLightTint(s) {
      let r = 0, g = 0, b = 0, wsum = 0;
      (s.lights || []).forEach(fix => {
        if (!isFixtureActive(fix)) return;
        const rt = getAnimatedFixtureRuntime(fix, s);
        const rgb = parseCssColor(rt.color);
        if (!rgb) return;
        const w = Math.max(0, rt.intensity) / 100;
        r += rgb[0] * w; g += rgb[1] * w; b += rgb[2] * w; wsum += w;
      });
      if (wsum <= 0.01) return { color: null, strength: 0 };
      return { color: `rgb(${Math.round(r / wsum)},${Math.round(g / wsum)},${Math.round(b / wsum)})`, strength: Math.min(1, wsum / 2) };
    }

    function buildBackdropImageStripsSVG(s, asset, tl, tr, br, bl, isBacksideView) {
      const { width } = getStageHalfDims(s);
      const bd = s.backdrop || {};
      const isWhiteMode = (s.ambient ?? 100) >= 80;
      const react = bd.lightReact ?? 0.85;
      // From behind the wall ([R]) the whole wall group is already drawn at ~0.14 → the backdrop reads as
      // a faint ~0.15 scrim; from the front it uses the user's opacity
      const opacity = isBacksideView ? 1 : (bd.opacity ?? 1);

      // Cover-fit the image onto the wall (wall aspect = width / 3.5 m), centred
      const wallAspect = width / BACKDROP_WALL_H;
      const S = 1000;
      let imgW = S, imgH = S, imgX = 0, imgY = 0;
      if (asset.aspect > wallAspect) { imgW = S * asset.aspect / wallAspect; imgX = -(imgW - S) / 2; }
      else { imgH = S * wallAspect / asset.aspect; imgY = -(imgH - S) / 2; }

      const lerp = (p, q, t) => ({ x: p.screenX + (q.screenX - p.screenX) * t, y: p.screenY + (q.screenY - p.screenY) * t });
      let strips = '';
      for (let i = 0; i < BACKDROP_STRIPS; i++) {
        const u0 = i / BACKDROP_STRIPS, u1 = (i + 1) / BACKDROP_STRIPS;
        const t0 = lerp(tl, tr, u0), t1 = lerp(tl, tr, u1);
        const b0 = lerp(bl, br, u0), b1 = lerp(bl, br, u1);
        const mat = computeAffineMatrixFrom3Points(
          { x: u0 * S, y: 0 }, { x: u1 * S, y: 0 }, { x: u0 * S, y: S },
          t0, t1, b0
        );
        if (!mat) continue;
        // 0.7 px overlap toward the next strip (in its screen direction)
        const dirX = Math.sign(t1.x - t0.x) || 1;
        const pad = dirX * 0.7;
        const clipPts = `${t0.x.toFixed(1)},${t0.y.toFixed(1)} ${(t1.x + pad).toFixed(1)},${t1.y.toFixed(1)} ${(b1.x + pad).toFixed(1)},${b1.y.toFixed(1)} ${b0.x.toFixed(1)},${b0.y.toFixed(1)}`;
        strips += `
          <clipPath id="bd-strip-${i}"><polygon points="${clipPts}" /></clipPath>
          <g clip-path="url(#bd-strip-${i})"><g transform="${mat}">
            <image href="${asset.dataUrl}" x="${imgX.toFixed(1)}" y="${imgY.toFixed(1)}" width="${imgW.toFixed(1)}" height="${imgH.toFixed(1)}" preserveAspectRatio="none" />
          </g></g>`;
      }

      // Theatre-cyc response: ambient / blackout darkening + a multiply wash in the lights' colour
      let brightness = 1;
      let tintHTML = '';
      if (!isWhiteMode) {
        const tint = getStageLightTint(s);
        const lit = Math.min(1, 0.22 + (s.ambient ?? 15) / 100 + tint.strength * 0.55);
        brightness = 1 - react * (1 - lit);
        if (tint.color && react > 0.01) {
          const wallPts = `${tl.screenX.toFixed(1)},${tl.screenY.toFixed(1)} ${tr.screenX.toFixed(1)},${tr.screenY.toFixed(1)} ${br.screenX.toFixed(1)},${br.screenY.toFixed(1)} ${bl.screenX.toFixed(1)},${bl.screenY.toFixed(1)}`;
          tintHTML = `<polygon points="${wallPts}" fill="${tint.color}" opacity="${(0.32 * react * tint.strength).toFixed(3)}" style="mix-blend-mode: multiply;" />`;
        }
      }
      return `
        <g opacity="${opacity.toFixed(2)}" style="filter: brightness(${brightness.toFixed(3)});">${strips}</g>
        ${tintHTML}
      `;
    }

    // ---------------------------------------------------------------------------------
    // CUSTOM STICKER PROPS — billboard (always faces the camera) or panel (fixed stage angle).
    // Lighting: the existing optics hit test on the prop's floor spot → brightness() on the OUTER
    // group, so the white die-cut rim darkens with the blackout (no glow-in-the-dark stickers).
    // ---------------------------------------------------------------------------------
    const CUSTOM_PROP_BASE_H = 105;

    function getCustomPropLightBrightness(cp, allObjs, s) {
      if ((s.ambient ?? 100) >= 80 || !Array.isArray(s.lights)) return 1;
      const probe = { id: cp.id, kind: 'prop', x: cp.x, z: cp.z, w: 0.5, h: 1.0 };
      let maxHit = 0;
      s.lights.forEach(fix => {
        const res = evaluateFixtureHitOnObject(fix, probe, allObjs, s);
        if (res.hitFactor > maxHit) maxHit = res.hitFactor;
      });
      const ambientLift = Math.max(0, (s.ambient ?? 15) / 100) * 0.6;
      return Math.max(0.18, Math.min(1.05, 0.2 + ambientLift + maxHit * 0.85));
    }

    // ---------------------------------------------------------------------------------
    // PROP ↔ STAGE LIGHT COUPLING — the very same light list the pawn floor shadows use: active stage
    // fixtures in the blackout look, hit-tested on the prop's floor spot by evaluateFixtureHitOnObject,
    // light position = fixture source (optical height + moving-head sweep deflection), strongest first.
    // ---------------------------------------------------------------------------------
    const PROP_SHADOW_MAX_LIGHTS = 3;
    const PROP_SHADOW_COLOR = '#14100d';

    // ---- Sweep / wave moving heads: live aim point + live floor beam, exactly as the pool is drawn ----
    // liveTx/liveTz = getAnimatedFixtureRuntime targX/targZ (z normalised), beam radii = the same
    // getFixtureBeamRadiiMeters(fix, distFactor) the floor pool uses (prism facets 0.72×, orbited).
    const PROP_SWEEP_CORE = 0.55;   // normalised beam distance where the light is still full
    const PROP_SWEEP_FADE = 1.25;   // d ≥ beamR·1.25 → 0
    const PROP_SWEEP_CLIP_SCALE = 1.08;

    function isPropSweepFixture(fix) {
      return isMovingFixture(fix) && (fix.fxType === 'sweep' || fix.fxType === 'wave');
    }

    function getFixtureLiveBeamFacets(fix, s) {
      const { halfD } = getStageHalfDims(s);
      const rt = getAnimatedFixtureRuntime(fix, s);
      const src3D = computeFixture3DStageSource(fix, s);
      const throwDist = Math.hypot(src3D.lx - src3D.fx, src3D.ly, (src3D.lz - src3D.fz) * halfD);
      const distFactor = fix.areaCode ? 1.0 : Math.max(0.72, Math.min(1.42, throwDist / 4.4));
      const { rxM, rzM } = getFixtureBeamRadiiMeters(fix, distFactor, s);
      const prismCount = (fix.type === 'moving_spot' || fix.type === 'moving_beam') ? (Number(fix.prism) || 1) : 1;
      const facets = [];
      if (prismCount > 1) {
        const orbit = 0.52 * (rxM / 1.1);
        for (let p = 0; p < prismCount; p++) {
          const ang = (p / prismCount) * Math.PI * 2 + (rt.rotDeg * Math.PI) / 180;
          facets.push({ x: rt.targX + Math.cos(ang) * orbit, z: rt.targZ + (Math.sin(ang) * orbit) / halfD, rx: rxM * 0.72, rz: rzM * 0.72 });
        }
      } else {
        facets.push({ x: rt.targX, z: rt.targZ, rx: rxM, rz: rzM });
      }
      return { rt, src3D, facets, liveTx: rt.targX, liveTz: rt.targZ };
    }

    function buildSweepLightContrib(fix, cp, probe, allObjs, s, halfD) {
      const live = getFixtureLiveBeamFacets(fix, s);
      const { rt, src3D, facets, liveTx, liveTz } = live;
      const ratio = rt.intensity / 100;
      if (ratio <= 0.02) return null;
      // d / beamR on the very ellipse the pool is drawn with (z radius is in normalised units there)
      let normD = Infinity;
      facets.forEach(f => {
        const n = Math.hypot((cp.x - f.x) / Math.max(0.25, f.rx), (cp.z - f.z) / Math.max(0.18, f.rz));
        if (n < normD) normD = n;
      });
      if (normD >= PROP_SWEEP_FADE) return null;
      const u = Math.max(0, Math.min(1, (PROP_SWEEP_FADE - normD) / (PROP_SWEEP_FADE - PROP_SWEEP_CORE)));
      const liveHit = u * u * (3 - 2 * u);   // smoothstep rise as the beam arrives, fade as it leaves
      if (liveHit <= 0.002) return null;
      // occlusion only from the regular hit test (it has no say on coverage here)
      const hit = evaluateFixtureHitOnObject(fix, probe, allObjs, s);
      const occl = hit.occluded && hit.coverage > 0.004 && ratio > 0
        ? Math.max(0.2, Math.min(1, hit.hitFactor / (hit.coverage * ratio)))
        : 1;
      const base = getFixtureTargetPos(fix, s);
      const sweepDx = liveTx - base.x;
      const sweepDz = (liveTz - base.z) * halfD;
      const deflX = Math.max(-0.85, Math.min(0.85, (liveTx - cp.x) * 0.48));
      const deflZ = Math.max(-0.48, Math.min(0.48, (liveTz - cp.z) * 0.42));
      return {
        fix, hit, intensity: ratio * liveHit * occl, liveHit, live,
        Lx: src3D.lx + deflX + sweepDx * 0.52,
        Ly: getEffectiveOpticalHeight(fix, src3D),
        Lz: src3D.lz * halfD + deflZ + sweepDz * 0.35
      };
    }

    function getCustomPropLightContribs(cp, allObjs, s) {
      if ((s.ambient ?? 100) >= 80 || !Array.isArray(s.lights)) return [];
      const { halfD } = getStageHalfDims(s);
      const probe = { id: cp.id, kind: 'prop', x: cp.x, z: cp.z, w: 0.5, h: 1.0 };
      const out = [];
      s.lights.forEach(fix => {
        if (!isFixtureActive(fix)) return;
        if (isPropSweepFixture(fix)) {
          const c = buildSweepLightContrib(fix, cp, probe, allObjs, s, halfD);
          if (c) out.push(c);
          return;
        }
        const hit = evaluateFixtureHitOnObject(fix, probe, allObjs, s);
        if (!(hit.hitFactor > 0.015) || !hit.src3D) return;
        out.push({
          fix, hit, intensity: hit.hitFactor,
          Lx: hit.src3D.lx + (hit.sweepDeflectX || 0),
          Ly: getEffectiveOpticalHeight(fix, hit.src3D),
          Lz: hit.src3D.lz * halfD + (hit.sweepDeflectZ || 0)
        });
      });
      return out.sort((a, b) => b.intensity - a.intensity);
    }

    // 3D panel brightness: each light is weighted by where it hits the face the camera sees —
    // straight on 1.0× · grazing 0.75× · from behind (back light) 0.32× → a paper flat in back light reads
    // as a silhouette, while the ambient term keeps it from going black outside the blackout look.
    function getCustomPanelLightBrightness(cp, allObjs, s, faceNx, faceNz) {
      if ((s.ambient ?? 100) >= 80 || !Array.isArray(s.lights)) return 1;
      const { halfD } = getStageHalfDims(s);
      const cx = cp.x, cz = cp.z * halfD;
      let best = 0;
      getCustomPropLightContribs(cp, allObjs, s).forEach(c => {
        const dx = c.Lx - cx, dz = c.Lz - cz;
        const len = Math.hypot(dx, dz) || 1;
        const dot = (dx * faceNx + dz * faceNz) / len;
        const weight = dot >= 0 ? 0.75 + 0.25 * dot : 0.32;
        best = Math.max(best, c.intensity * weight);
      });
      const ambientLift = Math.max(0, (s.ambient ?? 15) / 100) * 0.6;
      return Math.max(0.16, Math.min(1.05, 0.2 + ambientLift + best * 0.85));
    }

    // ---- Prop-shaped silhouettes (one solid #14100d copy of the shown image, ≤ 180 px) ----
    window._propShadowCache = window._propShadowCache || {};
    const propShadowPending = new Set();

    async function generatePropShadowSilhouette(cleanDataUrl) {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = cleanDataUrl;
      });
      const k = Math.min(1, 180 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0, cv.width, cv.height);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = PROP_SHADOW_COLOR;
      g.fillRect(0, 0, cv.width, cv.height);
      return cv.toDataURL('image/png');
    }

    // Silhouette of exactly the image the prop shows (rim included for sticker / standee). Assets
    // uploaded now carry one (shadowSilhouetteUrl); older ones get it generated once, lazily, here.
    function getPropShadowSilhouetteUrl(cp, asset) {
      const src = getCustomPropImageSource(cp, asset);
      const kind = src.href === asset.dataUrl ? 'clean' : 'baked';
      if (kind === 'clean' && asset.shadowSilhouetteUrl) return asset.shadowSilhouetteUrl;
      const key = `${asset.id}:${kind}`;
      if (window._propShadowCache[key]) return window._propShadowCache[key];
      if (!propShadowPending.has(key)) {
        propShadowPending.add(key);
        generatePropShadowSilhouette(src.href)
          .then(url => { window._propShadowCache[key] = url; renderDioramaStage(); })
          .catch(() => {})
          .finally(() => propShadowPending.delete(key));
      }
      return null;
    }

    // Floor point where the ray light → P meets y = 0 (low lights never fan out to infinity)
    function projectShadowPointToFloor(P, L) {
      const effLy = Math.max(L.y, P.y + 0.55);
      const t = effLy / Math.max(0.05, effLy - P.y);
      return { x: L.x + t * (P.x - L.x), y: 0, z: L.z + t * (P.z - L.z) };
    }

    // Real directional floor shadows of one custom prop (≤ 3 strongest lights), in world metres
    function buildCustomPropCastShadowsSVG(cp, asset, allObjs, s) {
      if (cp.castShadow === false) return '';
      const contribs = getCustomPropLightContribs(cp, allObjs, s).slice(0, PROP_SHADOW_MAX_LIGHTS);
      if (!contribs.length) return '';
      const url = getPropShadowSilhouetteUrl(cp, asset);
      if (!url) return '';
      const { halfD } = getStageHalfDims(s);
      const aspect = asset.aspect || 1;
      // the same size the prop is drawn at: 3D panel 1.1·scale m tall; billboard 105 px → 0.833·scale m
      const worldH = cp.mode === 'panel' ? 2 * PANEL_HALF_W_PER_ASPECT * cp.scale : (CUSTOM_PROP_BASE_H / 126) * cp.scale;
      const halfW = cp.mode === 'panel' ? PANEL_HALF_W_PER_ASPECT * cp.scale * aspect : worldH * aspect / 2;
      const y0 = cp.yOffset || 0, y1 = y0 + worldH;
      const cx = cp.x, cz = cp.z * halfD;
      const maxReach = 4.2 * cp.scale;
      const ambientDim = 1 - Math.max(0, Math.min(1, (s.ambient ?? 15) / 100)) * 0.6;
      const clampToReach = (p) => {
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d <= maxReach) return p;
        // soft clamp: keep the direction, ease the length toward the limit
        const soft = maxReach + (1 - Math.exp(-(d - maxReach) / maxReach)) * maxReach * 0.25;
        return { x: cx + (dx / d) * soft, y: 0, z: cz + (dz / d) * soft };
      };
      let html = '';
      contribs.forEach(c => {
        const L = { x: c.Lx, y: c.Ly, z: c.Lz };
        let rx, rz;
        if (cp.mode === 'panel') {
          const yr = ((cp.yaw || 0) * Math.PI) / 180;
          rx = Math.cos(yr); rz = -Math.sin(yr);
        } else {
          // billboard: always the full cut-out, turned square to the light
          const dx = cx - c.Lx, dz = cz - c.Lz, len = Math.hypot(dx, dz) || 1;
          rx = -dz / len; rz = dx / len;
        }
        let left = { x: cx - rx * halfW, z: cz - rz * halfW }, right = { x: cx + rx * halfW, z: cz + rz * halfW };
        if (cp.flip) [left, right] = [right, left];
        const BL = clampToReach(projectShadowPointToFloor({ x: left.x, y: y0, z: left.z }, L));
        const BR = clampToReach(projectShadowPointToFloor({ x: right.x, y: y0, z: right.z }, L));
        const TL = clampToReach(projectShadowPointToFloor({ x: left.x, y: y1, z: left.z }, L));
        const sBL = project3D(BL.x, 0, BL.z), sBR = project3D(BR.x, 0, BR.z), sTL = project3D(TL.x, 0, TL.z);
        const a = (sBR.screenX - sBL.screenX) / 100, b = (sBR.screenY - sBL.screenY) / 100;
        const cc = (sBL.screenX - sTL.screenX) / 100, d = (sBL.screenY - sTL.screenY) / 100;
        if (Math.abs(a * d - b * cc) <= 0.001) return;
        let op = Math.max(0.14, Math.min(0.52, (0.14 + 0.42 * Math.min(1, c.intensity)) * ambientDim));
        if (c.live) op *= c.liveHit;   // sweep: the shadow grows in and dies out with the passing beam
        if (op <= 0.004) return;
        const img = `<image href="${url}" x="0" y="0" width="100" height="100" preserveAspectRatio="none" transform="matrix(${a.toFixed(4)},${b.toFixed(4)},${cc.toFixed(4)},${d.toFixed(4)},${sTL.screenX.toFixed(2)},${sTL.screenY.toFixed(2)})" opacity="${op.toFixed(3)}" style="mix-blend-mode: multiply;" />`;
        if (c.live) {
          // only visible inside that light's live floor beam (1.08×), clip in screen space via a wrapper <g>
          const clipId = `prop-sweep-clip-${String(cp.id).replace(/[^\w-]/g, '_')}-${s.lights.indexOf(c.fix)}`;
          const polys = c.live.facets.map(f =>
            `<polygon points="${build3DFloorEllipsePolygon(f.x, f.z, f.rx * PROP_SWEEP_CLIP_SCALE, f.rz * PROP_SWEEP_CLIP_SCALE, 0, 32)}" />`).join('');
          html += `<clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">${polys}</clipPath><g clip-path="url(#${clipId})">${img}</g>`;
        } else {
          html += img;
        }
      });
      return html;
    }

    // Layer right above the floor's directional pawn shadows, below every actor / prop body, clipped to the floor
    function renderCustomPropCastShadows(s, allObjs) {
      let layer = document.getElementById('layer-prop-cast-shadows');
      if (!layer) {
        const anchor = document.getElementById('layer-directional-shadows');
        if (!anchor) return;
        layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        layer.id = 'layer-prop-cast-shadows';
        layer.setAttribute('clip-path', 'url(#stage-floor-clip)');
        layer.setAttribute('pointer-events', 'none');
        anchor.after(layer);
      }
      let html = '';
      (s.customProps || []).forEach(cp => {
        const asset = globalPropLibrary[cp.assetId];
        if (asset) html += buildCustomPropCastShadowsSVG(cp, asset, allObjs, s);
      });
      layer.innerHTML = html;
    }

    // Which image a prop shows: 'clean' = the plain cut-out; sticker / standee = the baked die-cut rim
    // (an asset that has not been baked yet falls back to the live SVG rim filter)
    function getCustomPropImageSource(cp, asset) {
      if (cp.style === 'clean') return { href: asset.dataUrl, liveRim: false };
      if (asset.bakedStickerUrl) return { href: asset.bakedStickerUrl, liveRim: false };
      return { href: asset.dataUrl, liveRim: true };
    }

    function buildCustomStickerPropSVG(cp, asset, allObjs, s) {
      if (cp.mode === 'panel') return buildCustomPanelPropSVG(cp, asset, allObjs, s);
      const { halfD } = getStageHalfDims(s);
      const base = project3D(cp.x, cp.yOffset || 0, cp.z * halfD);
      const floor = project3D(cp.x, 0, cp.z * halfD);
      const h = CUSTOM_PROP_BASE_H * cp.scale * base.scale;
      const w = h * (asset.aspect || 1);
      const brightness = getCustomPropLightBrightness(cp, allObjs, s);
      const selected = editorState.selectedActorId === cp.id && !isCaptureCleanView();
      const src = getCustomPropImageSource(cp, asset);

      // Billboard: always faces the camera
      const sx = cp.flip ? -1 : 1;
      const showBack = false;
      const imgFilter = src.liveRim ? 'filter="url(#prop-sticker-outline)"' : '';
      const standee = cp.style === 'standee' && !showBack ? `
        <ellipse cx="0" cy="1" rx="${(w * 0.34 + 6).toFixed(1)}" ry="${(Math.max(4, h * 0.05)).toFixed(1)}" fill="#a86f44" stroke="#231f20" stroke-width="2" />
        <rect x="${(-w * 0.22).toFixed(1)}" y="${(-Math.max(3, h * 0.03)).toFixed(1)}" width="${(w * 0.44).toFixed(1)}" height="${(Math.max(3, h * 0.03)).toFixed(1)}" rx="1.5" fill="#5e371f" />` : '';
      const backBoard = showBack ? `<rect x="${(-w / 2).toFixed(1)}" y="${(-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#5e371f" stroke-width="2" stroke-dasharray="6 4" opacity="0.5" />` : '';

      // Floor contact shadow (smaller and softer when the prop floats on a shelf / in the air)
      const lift = Math.min(1, (cp.yOffset || 0) / 2.5);
      const shRx = (w * 0.42 + 4) * (1 - lift * 0.5);
      const shadow = `<ellipse cx="${floor.screenX.toFixed(1)}" cy="${(floor.screenY + 2).toFixed(1)}" rx="${shRx.toFixed(1)}" ry="${(Math.max(3, shRx * 0.22)).toFixed(1)}" fill="rgba(0,0,0,${(0.3 * (1 - lift * 0.6)).toFixed(2)})" filter="url(#shadow-contact-umbra)" pointer-events="none" />`;

      return `
        ${shadow}
        <g class="draggable-actor" data-actor="${cp.id}" data-drag-type="customProp" data-prop-id="${cp.id}" transform="translate(${base.screenX.toFixed(1)}, ${base.screenY.toFixed(1)})" style="filter: brightness(${brightness.toFixed(3)});">
          ${standee}
          <g transform="scale(${sx.toFixed(3)}, 1)">
            <g ${imgFilter}>
              <image href="${src.href}" x="${(-w / 2).toFixed(1)}" y="${(-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMax meet" />
            </g>
            ${backBoard}
          </g>
          ${selected ? `<rect x="${(-w / 2 - 4).toFixed(1)}" y="${(-h - 4).toFixed(1)}" width="${(w + 8).toFixed(1)}" height="${(h + 8).toFixed(1)}" rx="6" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="5 3" pointer-events="none" />` : ''}
        </g>
      `;
    }

    // ---------------------------------------------------------------------------------
    // 3D STICKER PANEL — a flat board standing on the stage at cp.yaw (real perspective, no squash):
    //   halfWorldW = 0.55 · scale · aspect (m), height = 1.1 · scale (m), raised by yOffset.
    //   P_L = (x − cos·hw, y, z + sin·hw) · P_R = (x + cos·hw, y, z − sin·hw) → its bottom edge runs exactly
    //   along the floor perspective; the image is mapped onto the (P_L, P_R, P_L + H) plane.
    //   facingDot (board normal · direction to the camera) picks the face: front = the sticker; back =
    //   theatre birch plywood (default) or the mirrored print ('double'). A wooden triangle strut stands
    //   behind the board (drawn behind it from the front, on top of the plywood from the back).
    // ---------------------------------------------------------------------------------
    const PANEL_HALF_W_PER_ASPECT = 0.55;
    const PANEL_IMG_UNITS = 100;          // local height of the image box that the affine map stretches

    function buildCustomPanelPropSVG(cp, asset, allObjs, s) {
      const { halfD } = getStageHalfDims(s);
      const aspect = asset.aspect || 1;
      const hw = PANEL_HALF_W_PER_ASPECT * cp.scale * aspect;
      const H = 2 * PANEL_HALF_W_PER_ASPECT * cp.scale;
      const y0 = cp.yOffset || 0;
      const yawRad = ((cp.yaw || 0) * Math.PI) / 180;
      const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
      const cx = cp.x, cz = cp.z * halfD;
      // tangent (along the board, screen right at yaw 0) and normal (the sticker side, toward the audience at yaw 0)
      const tx = cosY, tz = -sinY, nx = sinY, nz = cosY;
      const P = (along, up, back = 0) => project3D(cx + tx * along - nx * back, y0 + up, cz + tz * along - nz * back);
      const pt = (p) => `${p.screenX.toFixed(1)},${p.screenY.toFixed(1)}`;

      // Which face the camera sees (camera sits 14.5 m from the pivot along the view direction)
      const camYaw = ((viewCam.yaw || 0) * Math.PI) / 180, camPitch = ((viewCam.pitch ?? 24) * Math.PI) / 180;
      const camX = Math.sin(camYaw) * Math.cos(camPitch) * 14.5, camZ = Math.cos(camYaw) * Math.cos(camPitch) * 14.5;
      const facingDot = nx * (camX - cx) + nz * (camZ - cz);
      const front = facingDot >= 0;
      const tangentDot = tx * (camX - cx) + tz * (camZ - cz);

      const BL = P(-hw, 0), BR = P(hw, 0), TL = P(-hw, H), TR = P(hw, H);
      const W = PANEL_IMG_UNITS * aspect, IH = PANEL_IMG_UNITS;
      // cp.flip mirrors the print on the board (source x reversed)
      const sx0 = cp.flip ? W : 0, sx1 = cp.flip ? 0 : W;
      const mat = computeAffineMatrixFrom3Points(
        { x: sx0, y: IH }, { x: sx1, y: IH }, { x: sx0, y: 0 },
        { x: BL.screenX, y: BL.screenY }, { x: BR.screenX, y: BR.screenY }, { x: TL.screenX, y: TL.screenY });
      if (!mat) return '';

      const src = getCustomPropImageSource(cp, asset);
      const k = Math.max(0.6, Math.min(1.8, BL.scale || 1));
      const ink = '#231f20';
      const imageTag = (href, extra = '') => `<image href="${href}" x="0" y="0" width="${W.toFixed(1)}" height="${IH}" preserveAspectRatio="xMidYMax meet" ${extra} />`;

      // ① the board
      let board;
      if (front) {
        board = `<g transform="${mat}"><g ${src.liveRim ? 'filter="url(#prop-sticker-outline)"' : ''}>${imageTag(src.href)}</g></g>`;
      } else if (cp.backside === 'double') {
        board = `<g transform="${mat}" style="filter: brightness(0.86);">${imageTag(src.href)}</g>`;
      } else {
        // birch plywood in the panel's own silhouette (rim included) — the mirrored mapping is the true back view
        board = `<g transform="${mat}"><g filter="url(#prop-plywood-back)">${imageTag(asset.bakedStickerUrl || asset.dataUrl)}</g></g>`;
      }

      // ② triangle strut behind the board: spine on the back face, diagonal leg to the floor behind
      let strut = '';
      if (cp.showStrut !== false) {
        const hs = H * 0.62, depth = Math.max(0.2, H * 0.42), half = 0.022, gap = 0.012;
        const tri = (o) => ({ a: P(o, hs, gap), b: P(o, 0, gap), c: P(o, 0, depth) });
        const L = tri(-half), R = tri(half);
        const near = tangentDot >= 0 ? R : L, far = tangentDot >= 0 ? L : R;
        const sw = (1.5 * k).toFixed(2);
        strut = `
          <g stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round">
            <polygon points="${pt(far.a)} ${pt(far.b)} ${pt(far.c)}" fill="#835528" />
            <polygon points="${pt(L.a)} ${pt(R.a)} ${pt(R.c)} ${pt(L.c)}" fill="#7a4d26" />
            <polygon points="${pt(L.b)} ${pt(R.b)} ${pt(R.c)} ${pt(L.c)}" fill="#6b4220" />
            <polygon points="${pt(near.a)} ${pt(near.b)} ${pt(near.c)}" fill="#9e6b3b" />
          </g>`;
      }

      // ③ standee: a wooden slot base turned with the board
      let standee = '';
      if (cp.style === 'standee') {
        const ra = hw * 0.78 + 0.06, rb = 0.17, seg = 22;
        const ring = (up) => Array.from({ length: seg }, (_, i) => {
          const th = (i / seg) * Math.PI * 2;
          return pt(P(Math.cos(th) * ra, up, Math.sin(th) * rb));
        }).join(' ');
        standee = `
          <g stroke="${ink}" stroke-width="${(1.6 * k).toFixed(2)}" stroke-linejoin="round">
            <polygon points="${ring(0)}" fill="#6b4220" />
            <polygon points="${ring(0.045)}" fill="#a86f44" />
            <polygon points="${pt(P(-hw * 0.6, 0.045, -0.025))} ${pt(P(hw * 0.6, 0.045, -0.025))} ${pt(P(hw * 0.6, 0.045, 0.025))} ${pt(P(-hw * 0.6, 0.045, 0.025))}" fill="#5e371f" stroke-width="${(0.9 * k).toFixed(2)}" />
          </g>`;
      }

      // ④ contact shadow on the floor, turned with the board (fainter when the board floats)
      const lift = Math.min(1, y0 / 2.5);
      const shA = hw * 0.95 + 0.05, shB = (cp.showStrut !== false ? 0.22 : 0.12) + 0.04, shSeg = 24;
      const shadowPts = Array.from({ length: shSeg }, (_, i) => {
        const th = (i / shSeg) * Math.PI * 2;
        return pt(P(Math.cos(th) * shA * (1 - lift * 0.4), -y0, Math.sin(th) * shB + (cp.showStrut !== false ? 0.1 : 0)));
      }).join(' ');
      const shadow = `<polygon points="${shadowPts}" fill="rgba(0,0,0,${(0.3 * (1 - lift * 0.6)).toFixed(2)})" filter="url(#shadow-contact-umbra)" pointer-events="none" />`;

      // incidence-angle shading: lights weighted against the face the camera sees
      const brightness = getCustomPanelLightBrightness(cp, allObjs, s, front ? nx : -nx, front ? nz : -nz);
      const selected = editorState.selectedActorId === cp.id && !isCaptureCleanView();
      const outline = selected ? `<polygon points="${pt(BL)} ${pt(BR)} ${pt(TR)} ${pt(TL)}" fill="none" stroke="#f59e0b" stroke-width="${(1.6 * k).toFixed(2)}" stroke-dasharray="5 3" pointer-events="none" />` : '';
      const layers = front ? `${standee}${strut}${board}` : `${standee}${board}${strut}`;
      return `
        ${shadow}
        <g class="draggable-actor" data-actor="${cp.id}" data-drag-type="customProp" data-prop-id="${cp.id}" style="filter: brightness(${brightness.toFixed(3)});">
          ${layers}
          ${outline}
        </g>
      `;
    }

    function build3DFloorEllipsePolygon(cx, cz, rxMeters, rzMeters, rotDeg = 0, segments = 28) {
      const { halfD } = getStageHalfDims();
      const pts = [];
      const rotRad = (rotDeg * Math.PI) / 180;
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      for (let i = 0; i < segments; i++) {
        const ang = (i / segments) * Math.PI * 2;
        const lx = Math.cos(ang) * rxMeters;
        const lz = Math.sin(ang) * rzMeters;
        const rx = lx * cosR - lz * sinR;
        const rz = lx * sinR + lz * cosR;
        const p = project3D(cx + rx, 0, (cz + rz) * halfD);
        pts.push(`${p.screenX.toFixed(1)},${p.screenY.toFixed(1)}`);
      }
      return pts.join(' ');
    }

    function renderDioramaStage() {
      const s = stageState;
      ensureLightsArray(s);
      const rig = ensureRigging(s);
      const dims = getStageHalfDims(s);
      const isWhiteMode = (s.ambient ?? 100) >= 80;

      const plotLayer = document.getElementById('layer-2d-light-plot');
      if (viewportDisplayMode === 'plot2d') {
        if (plotLayer) {
          plotLayer.classList.remove('hidden');
          plotLayer.innerHTML = build2DLightPlotSVG(s);
        }
        renderTopDownMinimap(s, isWhiteMode);
        renderCaptureGuide16x9();
        return;
      } else if (plotLayer) {
        plotLayer.classList.add('hidden');
        plotLayer.innerHTML = '';
      }

      document.getElementById('stage-outer-bg')?.setAttribute('fill', isWhiteMode ? '#ffffff' : '#0b0d13');
      const modeBadge = document.getElementById('telemetry-mode-badge');
      if (modeBadge) modeBadge.textContent = isWhiteMode ? '☀️ 흰색 바탕' : '🌙 암전 조명';
      const sizeBadge = document.getElementById('telemetry-stage-size');
      if (sizeBadge) sizeBadge.textContent = `${dims.width.toFixed(1)}×${dims.depth.toFixed(1)}m`;

      const darkRatio = isWhiteMode ? 0 : Math.max(0, Math.min(0.86, (100 - (s.ambient ?? 15)) / 106));
      document.getElementById('stage-floor-darkness').setAttribute('opacity', darkRatio.toFixed(2));
      const hazeRatio = isWhiteMode ? 0 : Math.max(0, Math.min(0.24, ((s.haze ?? 35) / 100) * 0.22));
      document.getElementById('stage-haze-veil')?.setAttribute('opacity', hazeRatio.toFixed(2));

      document.getElementById('layer-3d-architecture').innerHTML = build3DAudienceAndStageBoxSVG(isWhiteMode);
      document.getElementById('layer-3d-proscenium-arch').innerHTML = build3DProsceniumArchSVG(isWhiteMode);

      let dynamicDefsHTML = '';
      let shutterClipsHTML = '';
      let maskHolesHTML = '';
      let floorPoolsHTML = '';
      let dirShadowsHTML = '';
      let backWallShadowsHTML = '';
      let leftSideWallShadowsHTML = '';
      let rightSideWallShadowsHTML = '';
      let beamsHTML = '';
      let fixtureUnitsHTML = '';

      const allSceneObjs = getAllSceneObjectsWithExtras(s);

      if (!isWhiteMode) {
        if (s.practicalLampOn) {
          const lx = s.lampX ?? -2.2;
          const lz = s.lampZ ?? -0.15;
          const lampPts = build3DFloorEllipsePolygon(lx, lz, 1.45, 0.42, 0);
          maskHolesHTML += `<polygon points="${lampPts}" fill="#000000" opacity="0.82" filter="url(#shadow-soft-penumbra)" />`;
          floorPoolsHTML += `<polygon points="${lampPts}" fill="#fbbf24" opacity="0.48" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: screen;" />`;
        }
        if (s.practicalLanternOn) {
          const lx = s.lanternX ?? (s.ax + 0.35);
          const lz = s.lanternZ ?? (s.az + 0.05);
          const lanPts = build3DFloorEllipsePolygon(lx, lz, 1.15, 0.34, 0);
          maskHolesHTML += `<polygon points="${lanPts}" fill="#000000" opacity="0.85" filter="url(#shadow-soft-penumbra)" />`;
          floorPoolsHTML += `<polygon points="${lanPts}" fill="#fde68a" opacity="0.52" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: screen;" />`;
        }
        if (s.practicalNeonOn) {
          const nx = s.neonX ?? 0;
          const ncol = s.neonColor || '#f43f5e';
          const neonPts = build3DFloorEllipsePolygon(nx, -0.82, 2.2, 0.36, 0);
          maskHolesHTML += `<polygon points="${neonPts}" fill="#000000" opacity="0.72" filter="url(#shadow-soft-penumbra)" />`;
          floorPoolsHTML += `<polygon points="${neonPts}" fill="${ncol}" opacity="0.45" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: screen;" />`;
        }
      }

      if (!isWhiteMode) {
        const activeAreaCount = s.lights.filter(f => f.areaCode && isFixtureActive(f)).length;

        // Precompute same-batten coordinate grouping for automatic horizontal icon spread (v11.0 Phase 3)
        const coordSlots = {};
        s.lights.forEach((f, i) => {
          const code = f.coord || computeFixture3DStageSource(f, s).coordCode;
          if (!coordSlots[code]) coordSlots[code] = [];
          coordSlots[code].push(i);
        });

        s.lights.forEach((fix, idx) => {
          const isActive = isFixtureActive(fix);
          const rt = getAnimatedFixtureRuntime(fix, s);
          const riserM = rt.riser || 0;
          const tFoot = project3D(rt.targX, riserM, rt.targZ * dims.halfD);
          const tHead = project3D(rt.targX, riserM + 1.05, rt.targZ * dims.halfD);

          const src = computeFixtureSourceScreenPos(fix, s);
          const peersAtCoord = coordSlots[src.coordCode] || [idx];
          const slotIndex = peersAtCoord.indexOf(idx);
          const spreadOffsetPx = peersAtCoord.length > 1
            ? (slotIndex - (peersAtCoord.length - 1) / 2) * 26
            : 0;
          const iconSrcX = src.srcX + spreadOffsetPx;
          const iconSrcY = src.srcY;

          const intensityRatio = rt.intensity / 100;
          const areaWashScale = (fix.areaCode && activeAreaCount > 3)
            ? Math.max(0.44, Math.sqrt(3 / activeAreaCount))
            : 1.0;
          const poolIntensity = intensityRatio * areaWashScale;

          const isEllip = fix.type === 'ellipsoidal';
          const isSpot = fix.type === 'moving_spot';
          const isBeam = fix.type === 'moving_beam';
          const isPar = fix.type === 'par';
          const isFollow = fix.type === 'follow_spot';
          const isLedBar = fix.type === 'led_bar';
          const isMov = isMovingFixture(fix);
          const col = rt.color || '#fde68a';
          const prismCount = (isSpot || isBeam) ? (Number(fix.prism) || 1) : 1;

          const isSelectedFix = idx === selectedLightIdx && !isCaptureCleanView();
          const strokeHi = isSelectedFix ? '#fde047' : '#231f20';
          const degToTarget = Math.atan2(tHead.screenY - iconSrcY, tHead.screenX - iconSrcX) * (180 / Math.PI) - 90;
          const fScale = Math.max(0.65, Math.min(1.22, src.scale));

          fixtureUnitsHTML += `
            <g class="draggable-fixture" data-fix-idx="${idx}" transform="translate(${iconSrcX.toFixed(1)}, ${iconSrcY.toFixed(1)}) scale(${fScale.toFixed(2)})" opacity="${isActive ? '1' : '0.45'}">
              <title>클릭: 상세 설정 열기 · 드래그: 바텐 좌표 이동 (${escHtml(fix.name || `Ch.${idx + 1}`)} · ${src.coordCode})</title>
              <circle cx="0" cy="4" r="30" fill="transparent" />
              ${src.mountType === 'batten' ? `<rect x="-6" y="-16" width="12" height="10" rx="2" fill="#78716c" stroke="#231f20" stroke-width="1.8" />` : ''}
              ${src.mountType === 'side' ? `<rect x="${src.worldX < 0 ? '-18' : '4'}" y="-4" width="14" height="8" rx="2" fill="#78716c" stroke="#231f20" stroke-width="1.8" />` : ''}
              <g transform="rotate(${degToTarget.toFixed(1)})">
                ${isLedBar ? `
                  <rect x="-36" y="-8" width="72" height="16" rx="4" fill="#18181b" stroke="${strokeHi}" stroke-width="2.4" />
                  <rect x="-30" y="3" width="60" height="5" rx="2" fill="${isActive ? col : '#71717a'}" />
                ` : isFollow ? `
                  <rect x="-13" y="-14" width="26" height="42" rx="5" fill="#1e293b" stroke="${strokeHi}" stroke-width="2.6" />
                  <ellipse cx="0" cy="28" rx="12" ry="4.5" fill="${isActive ? col : '#71717a'}" />
                ` : isMov ? `
                  <path d="M -16 -10 L -16 8 Q 0 14 16 8 L 16 -10" fill="none" stroke="${strokeHi}" stroke-width="3" />
                  <rect x="-12" y="-4" width="24" height="28" rx="6" fill="#1e1b4b" stroke="${strokeHi}" stroke-width="2.4" />
                  <ellipse cx="0" cy="24" rx="${isBeam ? '11' : '9'}" ry="4" fill="${isActive ? col : '#71717a'}" />
                ` : (isEllip || isPar) ? `
                  <rect x="-11" y="-10" width="22" height="34" rx="4" fill="#27272a" stroke="${strokeHi}" stroke-width="2.5" />
                  <polygon points="-14,24 14,24 10,14 -10,14" fill="#3f3f46" stroke="${strokeHi}" stroke-width="2" />
                  <ellipse cx="0" cy="24" rx="10" ry="4" fill="${isActive ? col : '#71717a'}" />
                ` : `
                  <rect x="-15" y="-8" width="30" height="22" rx="5" fill="#44403c" stroke="${strokeHi}" stroke-width="2.5" />
                  <ellipse cx="0" cy="14" rx="12" ry="5" fill="${isActive ? col : '#71717a'}" />
                `}
              </g>
              ${isCaptureCleanView() ? '' : `<rect x="-46" y="-29" width="92" height="16" rx="4" fill="${isSelectedFix ? '#fde047' : '#fffdf9'}" stroke="#231f20" stroke-width="1.6" />
              <text x="0" y="-18" fill="#18181b" font-size="8.6" font-weight="900" text-anchor="middle">${escHtml((fix.name || `Ch.${idx + 1}`).slice(0, 11))}</text>`}
            </g>
          `;

          if (!isActive || intensityRatio <= 0.02) return;

          const src3D = computeFixture3DStageSource(fix, s);
          const throwDist = Math.hypot(src3D.lx - src3D.fx, src3D.ly, (src3D.lz - src3D.fz) * dims.halfD);
          const distFactor = fix.areaCode ? 1.0 : Math.max(0.72, Math.min(1.42, throwDist / 4.4));
          const { rxM: baseRx, rzM: baseRz } = getFixtureBeamRadiiMeters(fix, distFactor, s);
          const poolRotDeg = isPar ? (Number(fix.parRot) || 0) : 0;

          if (isLedBar) {
            const cellMode = fix.ledCellMode || 'all';
            const col2 = fix.color2 || '#38bdf8';
            const barSpan = 2.8 * (dims.width / DEFAULT_STAGE_W);
            for (let c = 0; c < 6; c++) {
              let cellActive = true;
              let cellCol = col;
              if (cellMode === 'odd') cellActive = (c % 2 === 0);
              else if (cellMode === 'even') cellActive = (c % 2 === 1);
              else if (cellMode === 'grad2') cellCol = interpolateHexColor(col, col2, c / 5);
              else if (cellMode === 'chase') cellActive = (c === rt.chaseIndex || c === (rt.chaseIndex + 1) % 6);
              else if (cellMode === 'splitLR') cellCol = c < 3 ? col : col2;
              if (!cellActive) continue;

              const cxCell = rt.targX + ((c - 2.5) / 2.5) * (barSpan * 0.5);
              const cellPts = build3DFloorEllipsePolygon(cxCell, rt.targZ, 0.36 * (dims.width / DEFAULT_STAGE_W), 0.32 * (dims.depth / DEFAULT_STAGE_D), 0, 20);
              maskHolesHTML += `<polygon points="${cellPts}" fill="#000000" opacity="${Math.min(0.84, intensityRatio * 0.8).toFixed(2)}" filter="url(#shadow-soft-penumbra)" />`;
              floorPoolsHTML += `
                <polygon points="${cellPts}" fill="${cellCol}" opacity="${(intensityRatio * 0.52).toFixed(2)}" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: soft-light;" />
                <polygon points="${cellPts}" fill="${cellCol}" opacity="${(intensityRatio * 0.36).toFixed(2)}" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: screen;" />
              `;
            }
            return;
          }

          const subBeams = [];
          if (prismCount > 1) {
            const prismOrbit = 0.52 * (baseRx / 1.1);
            for (let p = 0; p < prismCount; p++) {
              const ang = (p / prismCount) * Math.PI * 2 + (rt.rotDeg * Math.PI) / 180;
              subBeams.push({
                x: rt.targX + Math.cos(ang) * prismOrbit,
                z: rt.targZ + (Math.sin(ang) * prismOrbit) / dims.halfD,
                rx: baseRx * 0.72,
                rz: baseRz * 0.72
              });
            }
          } else {
            subBeams.push({ x: rt.targX, z: rt.targZ, rx: baseRx, rz: baseRz });
          }

          const supportsBlades = ['ellipsoidal', 'moving_spot', 'fresnel', 'par'].includes(fix.type);
          const sh = (supportsBlades && fix.shutter) ? fix.shutter : { top: 0, bottom: 0, left: 0, right: 0 };
          const hasShutterCut = supportsBlades && (sh.top > 0 || sh.bottom > 0 || sh.left > 0 || sh.right > 0);
          const clipId = `shutter-clip-${idx}`;

          if (hasShutterCut) {
            const cL = -baseRx * 1.15 * (1 - sh.left / 48);
            const cR = baseRx * 1.15 * (1 - sh.right / 48);
            const cT = -baseRz * 1.25 * (1 - sh.top / 48);
            const cB = baseRz * 1.25 * (1 - sh.bottom / 48);
            const sRad = ((Number(fix.shutterRot) || 0) * Math.PI) / 180;
            const cosS = Math.cos(sRad);
            const sinS = Math.sin(sRad);
            const rotFloor = (lx, lz) => {
              const rx = lx * cosS - lz * sinS;
              const rz = lx * sinS + lz * cosS;
              return project3D(rt.targX + rx, 0, (rt.targZ + rz) * dims.halfD);
            };
            const p1 = rotFloor(cL, cT);
            const p2 = rotFloor(cR, cT);
            const p3 = rotFloor(cR, cB);
            const p4 = rotFloor(cL, cB);
            shutterClipsHTML += `
              <clipPath id="${clipId}">
                <polygon points="${p1.screenX.toFixed(1)},${p1.screenY.toFixed(1)} ${p2.screenX.toFixed(1)},${p2.screenY.toFixed(1)} ${p3.screenX.toFixed(1)},${p3.screenY.toFixed(1)} ${p4.screenX.toFixed(1)},${p4.screenY.toFixed(1)}" />
              </clipPath>
            `;
          }
          const clipAttr = hasShutterCut ? `clip-path="url(#${clipId})"` : '';

          const poolGradId = `pool-grad-${idx}`;
          const beamGradId = `beam-grad-${idx}`;
          const isHardEdge = !fix.frost && (isEllip || isSpot || isBeam || isFollow);

          dynamicDefsHTML += `
            <radialGradient id="${poolGradId}" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="${col}" stop-opacity="${(poolIntensity * (isHardEdge ? 0.68 : 0.48)).toFixed(2)}" />
              <stop offset="${isHardEdge ? '74%' : '56%'}" stop-color="${col}" stop-opacity="${(poolIntensity * (isHardEdge ? 0.48 : 0.22)).toFixed(2)}" />
              <stop offset="100%" stop-color="${col}" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="${beamGradId}" x1="${iconSrcX.toFixed(1)}" y1="${iconSrcY.toFixed(1)}" x2="${tFoot.screenX.toFixed(1)}" y2="${tFoot.screenY.toFixed(1)}" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="${col}" stop-opacity="${(poolIntensity * (isBeam ? 0.52 : 0.28)).toFixed(2)}" />
              <stop offset="55%" stop-color="${col}" stop-opacity="${(poolIntensity * (isBeam ? 0.28 : 0.12)).toFixed(2)}" />
              <stop offset="92%" stop-color="${col}" stop-opacity="${(poolIntensity * 0.03).toFixed(2)}" />
              <stop offset="100%" stop-color="${col}" stop-opacity="0" />
            </linearGradient>
          `;

          const hazeBoost = 0.55 + ((s.haze ?? 35) / 100) * 1.15;
          const beamFilter = (isBeam && !fix.frost) ? 'url(#beam-moving-beam)' : isHardEdge ? 'url(#beam-ellipsoidal)' : 'url(#beam-fresnel)';

          subBeams.forEach((st, sIdx) => {
            const poolPts = build3DFloorEllipsePolygon(st.x, st.z, st.rx, st.rz, poolRotDeg);
            const goboClipId = `gobo-pool-clip-${idx}-${sIdx}`;
            const hasGobo = (isEllip || isSpot || isBeam) && fix.gobo && fix.gobo !== 'none';
            const goboHTML = hasGobo
              ? build3DFloorGoboPatternSVG(fix.gobo, st.x, st.z, st.rx, st.rz, rt.rotDeg, col, poolIntensity, fix.frost ? 30 : fix.focus)
              : '';

            if (hasGobo) {
              shutterClipsHTML += `<clipPath id="${goboClipId}"><polygon points="${poolPts}" /></clipPath>`;
            }

            maskHolesHTML += `
              <g ${clipAttr}>
                <polygon points="${poolPts}" fill="#000000" opacity="${Math.min(0.88, poolIntensity * 0.84).toFixed(2)}" filter="url(#shadow-soft-penumbra)" />
                ${hasGobo ? `<g clip-path="url(#${goboClipId})">${goboHTML}</g>` : ''}
              </g>
            `;

            floorPoolsHTML += `
              <g ${clipAttr}>
                <polygon points="${poolPts}" fill="url(#${poolGradId})" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: soft-light;" />
                <polygon points="${poolPts}" fill="url(#${poolGradId})" opacity="${(0.42 * areaWashScale).toFixed(2)}" filter="url(#shadow-soft-penumbra)" style="mix-blend-mode: screen;" />
                ${hasGobo ? `<g clip-path="url(#${goboClipId})">${goboHTML}</g>` : ''}
              </g>
            `;

            const stFoot = project3D(st.x, riserM, st.z * dims.halfD);
            const bvx = stFoot.screenX - iconSrcX;
            const bvy = stFoot.screenY - iconSrcY;
            const bvLen = Math.max(1, Math.hypot(bvx, bvy));
            const pnx = -bvy / bvLen;
            const pny = bvx / bvLen;
            const shutterScaleW = 1 - ((sh.left || 0) + (sh.right || 0)) / 110;
            const beamHalfW = st.rx * 116 * stFoot.scale * Math.max(0.22, shutterScaleW);
            const s1x = iconSrcX - pnx * (isBeam ? 7 : 10) * fScale;
            const s1y = iconSrcY - pny * (isBeam ? 7 : 10) * fScale;
            const s2x = iconSrcX + pnx * (isBeam ? 7 : 10) * fScale;
            const s2y = iconSrcY + pny * (isBeam ? 7 : 10) * fScale;
            const e1x = stFoot.screenX + pnx * beamHalfW;
            const e1y = stFoot.screenY + pny * beamHalfW;
            const e2x = stFoot.screenX - pnx * beamHalfW;
            const e2y = stFoot.screenY - pny * beamHalfW;

            beamsHTML += `
              <polygon points="${s1x.toFixed(1)},${s1y.toFixed(1)} ${s2x.toFixed(1)},${s2y.toFixed(1)} ${e1x.toFixed(1)},${e1y.toFixed(1)} ${e2x.toFixed(1)},${e2y.toFixed(1)}"
                fill="url(#${beamGradId})" opacity="${Math.min(1, hazeBoost).toFixed(2)}" filter="${beamFilter}" style="mix-blend-mode: screen;" />
            `;
          });

          if (fix.target === 'free' && !fix.areaCode) {
            floorPoolsHTML += `
              <g class="draggable-actor" data-actor="lightFocus-${idx}" transform="translate(${tFoot.screenX.toFixed(1)}, ${tFoot.screenY.toFixed(1)})" style="pointer-events: all;">
                <circle cx="0" cy="0" r="16" fill="rgba(253,224,71,0.22)" stroke="${col}" stroke-width="2.2" stroke-dasharray="4 3" />
                <circle cx="0" cy="0" r="4.5" fill="${col}" stroke="#18181b" stroke-width="2" />
              </g>
            `;
          }

          allSceneObjs.forEach(obj => {
            const hit = evaluateFixtureHitOnObject(fix, obj, allSceneObjs, s);
            if (hit.hitFactor <= 0.015) return;

            let competingFill = 0;
            s.lights.forEach(otherFix => {
              if (otherFix.id === fix.id || !isFixtureActive(otherFix)) return;
              const otherRes = evaluateFixtureHitOnObject(otherFix, obj, allSceneObjs, s);
              if (otherRes.hitFactor > 0.05) competingFill += otherRes.hitFactor * 0.42;
            });
            const fillWashOutMult = Math.max(0.32, 1 - Math.min(0.68, competingFill));

            const oProj = stageToScreen(obj.x, obj.z);
            const shOpacity = Math.min(0.86, hit.hitFactor * 0.78 * fillWashOutMult);

            if (fix.elevation === 'foot_25') {
              backWallShadowsHTML += buildProsceniumBackWallShadowSVG(obj, fix, hit.src3D, shOpacity, col, hit);
            } else {
              dirShadowsHTML += buildProjectedFloorSilhouetteShadowSVG(obj, oProj, fix, shOpacity, hit.src3D, hit);
              backWallShadowsHTML += buildProsceniumBackWallShadowSVG(obj, fix, hit.src3D, shOpacity * 0.85, col, hit);
              const sideWallSh = buildProsceniumSideWallShadowSVG(obj, fix, hit.src3D, shOpacity, col, hit);
              if (sideWallSh) {
                if ((hit.src3D?.lx ?? 0) < 0) rightSideWallShadowsHTML += sideWallSh;
                else leftSideWallShadowsHTML += sideWallSh;
              }
            }
          });

          if (s.showBeamGuide && !isCaptureCleanView()) {
            const isSelected = idx === selectedLightIdx;
            const midX = (iconSrcX + tHead.screenX) / 2;
            const midY = (iconSrcY + tHead.screenY) / 2;
            beamsHTML += `
              <line x1="${iconSrcX.toFixed(1)}" y1="${iconSrcY.toFixed(1)}" x2="${tHead.screenX.toFixed(1)}" y2="${tHead.screenY.toFixed(1)}"
                stroke="${col}" stroke-width="${isSelected ? '2.4' : '1.4'}" stroke-dasharray="7 6" opacity="${isSelected ? '0.85' : '0.42'}" />
              <g transform="translate(${midX.toFixed(1)}, ${midY.toFixed(1)})">
                <rect x="-64" y="-11" width="128" height="19" rx="6" fill="#18181b" stroke="${col}" stroke-width="1.5" opacity="0.88" />
                <text x="0" y="2" fill="${col}" font-size="9.5" font-weight="900" text-anchor="middle">${escHtml(fix.name || `Ch.${idx + 1}`)} [${src.coordCode}]</text>
              </g>
            `;
          }
        });
      }

      // Practical lights (stand lamp · lantern · wall neon) are light sources on stage too: whatever they light casts
      // a floor shadow away from them. Reach and strength follow their pawn self-shading (computePawnLightingProfile).
      if (!isWhiteMode) {
        const practicals = [];
        if (s.practicalLampOn) practicals.push({ x: s.lampX ?? -2.2, z: s.lampZ ?? -0.15, y: 1.45, reach: 2.2, gain: 0.85 });
        if (s.practicalLanternOn) practicals.push({ x: s.lanternX ?? (s.ax + 0.35), z: s.lanternZ ?? (s.az + 0.05), y: 0.35, reach: 1.9, gain: 0.9 });
        if (s.practicalNeonOn) practicals.push({ x: s.neonX ?? 0, z: -0.92, y: 2.0, reach: 2.6, gain: 0.7 });
        practicals.forEach(p => {
          allSceneObjs.forEach(obj => {
            const dist = Math.hypot(obj.x - p.x, (obj.z - p.z) * dims.halfD);
            if (dist < 0.2 || dist >= p.reach) return;          // the thing holding the light / outside its glow
            // a bare bulb is a point source: crisp silhouette (coverage 1), darker the closer the object stands
            const strength = Math.min(0.75, 0.9 * Math.sqrt(1 - dist / p.reach) * p.gain);
            if (strength <= 0.05) return;
            dirShadowsHTML += buildProjectedFloorSilhouetteShadowSVG(obj, stageToScreen(obj.x, obj.z), { type: 'practical' },
              strength, { lx: p.x, ly: p.y, lz: p.z }, { coverage: 1, maxReach: Math.max(0.6, p.reach - dist + 0.3) });
          });
        });
      }

      document.getElementById('layer-3d-proscenium-walls').innerHTML = build3DProsceniumSideWallsSVG(isWhiteMode, darkRatio, leftSideWallShadowsHTML, rightSideWallShadowsHTML);
      document.getElementById('layer-3d-backdrop').innerHTML = build3DBackdropWallSVG(s, darkRatio, backWallShadowsHTML);

      const overheadBattens = rig.battenRows.filter(r => r.key !== 'FL');
      const hasAnySideFixture = Array.isArray(s.lights) && s.lights.some(f => parseBattenCoord(f.coord, s)?.isSide);
      let sideBoomsHTML = '';

      if (!isWhiteMode || s.showBeamGuide || hasAnySideFixture) {
        ['SL', 'SR'].forEach(sideKey => {
          const bx = getSideBoomX(sideKey, s);
          rig.sideWings.forEach(w => {
            const bz = w.z * dims.halfD;
            const pBot = project3D(bx, 0, bz);
            const pTop = project3D(bx, 3.15, bz);
            sideBoomsHTML += `
              <line x1="${pBot.screenX.toFixed(1)}" y1="${pBot.screenY.toFixed(1)}" x2="${pTop.screenX.toFixed(1)}" y2="${pTop.screenY.toFixed(1)}"
                stroke="${isWhiteMode ? '#cbd5e1' : '#475569'}" stroke-width="4.2" stroke-linecap="round" opacity="0.78" />
            `;
            rig.sideHeights.forEach(h => {
              const code = `${sideKey}${w.key}-${h.key}`;
              const pt = project3D(bx, h.y, bz);
              const isMountedHere = Array.isArray(s.lights) && s.lights.some(f => f.coord === code && f.on);
              sideBoomsHTML += `
                <circle cx="${pt.screenX.toFixed(1)}" cy="${pt.screenY.toFixed(1)}" r="${isMountedHere ? '4.5' : '2.8'}"
                  fill="${isMountedHere ? '#fde047' : (isWhiteMode ? '#78716c' : '#94a3b8')}" stroke="#18181b" stroke-width="1" />
                ${(s.showBeamGuide || isMountedHere) && !isCaptureCleanView() ? `
                  <text x="${(pt.screenX + (sideKey === 'SL' ? -7 : 7)).toFixed(1)}" y="${(pt.screenY + 3).toFixed(1)}"
                    fill="${isWhiteMode ? '#475569' : '#cbd5e1'}" font-size="8.5" font-family="monospace" font-weight="bold"
                    text-anchor="${sideKey === 'SL' ? 'end' : 'start'}">${code}</text>
                ` : ''}
              `;
            });
          });
        });
      }

      document.getElementById('layer-batten-pipes').innerHTML = overheadBattens.map(row => {
        const bz = row.z * dims.halfD;
        const pL = project3D(-dims.halfW, row.y, bz);
        const pR = project3D(dims.halfW, row.y, bz);
        let pinsHTML = '';
        if (!isWhiteMode || s.showBeamGuide) {
          rig.battenCols.forEach(col => {
            const pt = project3D(col.x, row.y, bz);
            pinsHTML += `
              <circle cx="${pt.screenX.toFixed(1)}" cy="${pt.screenY.toFixed(1)}" r="3.0" fill="${isWhiteMode ? '#78716c' : '#94a3b8'}" />
              ${(row.key === 'B1' || s.showBeamGuide) && !isCaptureCleanView() ? `
                <text x="${pt.screenX.toFixed(1)}" y="${(pt.screenY - 6).toFixed(1)}" fill="${isWhiteMode ? '#57534e' : '#94a3b8'}" font-size="8" font-family="monospace" font-weight="bold" text-anchor="middle">${row.key}-${col.key}</text>
              ` : ''}
            `;
          });
        }
        return `
          <line x1="${pL.screenX.toFixed(1)}" y1="${pL.screenY.toFixed(1)}" x2="${pR.screenX.toFixed(1)}" y2="${pR.screenY.toFixed(1)}" stroke="${isWhiteMode ? '#d6cfc2' : '#334155'}" stroke-width="4.5" stroke-linecap="round" opacity="0.68" />
          ${pinsHTML}
        `;
      }).join('') + sideBoomsHTML;

      document.getElementById('dynamic-light-defs').innerHTML = dynamicDefsHTML;
      document.getElementById('dynamic-shutter-clips').innerHTML = shutterClipsHTML;
      document.getElementById('mask-light-holes').innerHTML = maskHolesHTML;
      document.getElementById('layer-floor-lights').innerHTML = floorPoolsHTML;
      document.getElementById('layer-lux-heatmap').innerHTML = viewportDisplayMode === 'heatmap' ? build3DLuxHeatmapSVG(s) : '';
      document.getElementById('layer-directional-shadows').innerHTML = dirShadowsHTML;
      document.getElementById('layer-lighting-fx').innerHTML = beamsHTML;
      document.getElementById('layer-fixture-units').innerHTML = fixtureUnitsHTML;

      const distMeters = Math.hypot(s.bx - s.ax, (s.bz - s.az) * dims.halfD);
      const distText = `${distMeters.toFixed(1)}m`;
      const telDist = document.getElementById('tel-dist');
      const miniDist = document.getElementById('minimap-dist-label');
      if (telDist) telDist.textContent = `간격 ${distText}`;
      if (miniDist) miniDist.textContent = distText;

      const gizmoLayer = document.getElementById('layer-blocking-gizmo');
      if (gizmoLayer && isCaptureCleanView()) {
        // shooting view: no distance line / badge, facing arrows, selection ring, snap grid or ghost trail
        gizmoLayer.innerHTML = '';
      } else if (gizmoLayer) {
        if (s.showGizmo) {
          const pA = stageToScreen(s.ax, s.az);
          const pB = stageToScreen(s.bx, s.bz);
          const mx = (pA.screenX + pB.screenX) / 2;
          const my = (pA.screenY + pB.screenY) / 2;
          gizmoLayer.innerHTML = `
            <line x1="${pA.screenX.toFixed(1)}" y1="${pA.screenY.toFixed(1)}" x2="${pB.screenX.toFixed(1)}" y2="${pB.screenY.toFixed(1)}" stroke="#f59e0b" stroke-width="3" stroke-dasharray="8 6" />
            <circle cx="${pA.screenX.toFixed(1)}" cy="${pA.screenY.toFixed(1)}" r="5" fill="#f59e0b" />
            <circle cx="${pB.screenX.toFixed(1)}" cy="${pB.screenY.toFixed(1)}" r="5" fill="#f59e0b" />
            <g transform="translate(${mx.toFixed(1)}, ${(my - 14).toFixed(1)})">
              <rect x="-34" y="-11" width="68" height="20" rx="6" fill="#fde047" stroke="#231f20" stroke-width="1.8" />
              <text x="0" y="3" fill="#18181b" font-size="11" font-family="monospace" font-weight="900" text-anchor="middle">${distText}</text>
            </g>
          `;
        } else {
          gizmoLayer.innerHTML = '';
        }
        // Editor overlays: snap grid, previous-slide ghost trail, arrow-key selection ring
        gizmoLayer.insertAdjacentHTML('afterbegin', buildEditorOverlaysSVG(s));
      }
      if (editorState.selectedActorId && !isSelectableIdPresent(s, editorState.selectedActorId)) editorState.selectedActorId = null;
      if (typeof refreshNavHud === 'function') refreshNavHud();

      const renderQueue = [];
      const pawnsToDraw = [
        { id: 'pawnA', pawnKey: 'a', label: s.aName || '말 A', x: s.ax, z: s.az, emotion: s.aEmo || 'neutral', inverted: !!s.aInv, hair: s.aHair || 'none', coat: s.aCoat || '#e11d48', gaze: s.aGaze || 'right', sit: !!s.aSit, riser: s.riserA || 0 },
        { id: 'pawnB', pawnKey: 'b', label: s.bName || '말 B', x: s.bx, z: s.bz, emotion: s.bEmo || 'neutral', inverted: !!s.bInv, hair: s.bHair || 'none', coat: s.bCoat || '#0284c7', gaze: s.bGaze || 'left', sit: !!s.bSit, riser: s.riserB || 0 }
      ];
      (s.extraPawns || []).forEach(p => {
        pawnsToDraw.push({ id: p.id, extraRef: p, label: p.name, x: p.x, z: p.z, emotion: p.emo || 'neutral', inverted: !!p.inv, hair: 'none', coat: p.coat || '#eab308', gaze: p.gaze || 'front', sit: !!p.sit, riser: p.riser || 0 });
      });

      pawnsToDraw.forEach(p => {
        const pr = stageToScreen(p.x, p.z);
        renderQueue.push({ camZ: pr.camZ, html: build2DWoodenPawnSVG(p, allSceneObjs, s) });
      });

      const propsToDraw = [];
      if (s.tableOn) propsToDraw.push({ type: 'table', x: s.tableX ?? 0, z: s.tableZ ?? 0.32 });
      if (s.chairAOn) propsToDraw.push({ type: 'chairA', x: s.chairAX ?? -1.1, z: s.chairAZ ?? 0.22 });
      if (s.chairBOn) propsToDraw.push({ type: 'chairB', x: s.chairBX ?? 1.8, z: s.chairBZ ?? 0.22 });
      if (s.doorOn) propsToDraw.push({ type: 'door', x: s.doorX ?? 0, z: s.doorZ ?? -0.68, doorOpen: s.doorOpen ?? 45 });
      if (s.wallOn) propsToDraw.push({ type: 'wall', x: s.wallX ?? 0, z: s.wallZ ?? 0.25 });
      if (s.practicalLampOn) propsToDraw.push({ type: 'practicalLamp', x: s.lampX ?? -2.2, z: s.lampZ ?? -0.15 });
      if (s.practicalLanternOn) propsToDraw.push({ type: 'practicalLantern', x: s.lanternX ?? (s.ax + 0.35), z: s.lanternZ ?? (s.az + 0.05) });
      if (s.practicalNeonOn) propsToDraw.push({ type: 'practicalNeon', x: s.neonX ?? 0, z: -0.92, color: s.neonColor || '#f43f5e' });

      propsToDraw.forEach(prop => {
        const pr = stageToScreen(prop.x, prop.z);
        renderQueue.push({ camZ: pr.camZ - 0.02, html: build2DPropSVG(prop, allSceneObjs, s) });
      });

      // Prop-shaped directional floor shadows (stage lights, top 3 per prop) — a stage element, so also in [H] / PNG
      renderCustomPropCastShadows(s, allSceneObjs);

      // Custom sticker props share the same camera-depth queue as pawns and built-in props
      (s.customProps || []).forEach(cp => {
        const asset = globalPropLibrary[cp.assetId];
        if (!asset) return;
        const pr = stageToScreen(cp.x, cp.z);
        renderQueue.push({ camZ: pr.camZ - 0.01, html: buildCustomStickerPropSVG(cp, asset, allSceneObjs, s) });
      });

      renderQueue.sort((a, b) => a.camZ - b.camZ);
      document.getElementById('layer-actors').innerHTML = renderQueue.map(item => item.html).join('');
      document.getElementById('stage-frame-box')?.classList.toggle('stage-inverted', !!s.stageInvert);

      renderTopDownMinimap(s, isWhiteMode);
      renderCaptureGuide16x9();
    }

    // ---------------------------------------------------------------------------------
    // 16:9 YOUTUBE FRAME GUIDE — the 16:9 rectangle inscribed in the stage viewBox (this is exactly the
    // area a 📸 cut captures at 1920×1080). Anything outside it is dimmed; a dotted 90 % title-safe box
    // marks where subtitles / text stay readable. Topmost SVG layer, pointer-events none, hidden in the
    // clean view [H], while a cut is rendered, and in the 2D plot.
    // ---------------------------------------------------------------------------------
    const CAPTURE_W = 1920, CAPTURE_H = 1080;

    // Capture frame (gx, gy, gw, gh) in stage-SVG viewBox units
    function getCaptureFrameRect() {
      const svg = document.getElementById('stage-svg');
      const vb = svg?.viewBox?.baseVal;
      const vw = vb && vb.width ? vb.width : 1600, vh = vb && vb.height ? vb.height : 900;
      const vx = vb ? vb.x : 0, vy = vb ? vb.y : 0;
      const ratio = CAPTURE_W / CAPTURE_H;
      const gw = Math.min(vw, vh * ratio), gh = gw / ratio;
      return { gx: vx + (vw - gw) / 2, gy: vy + (vh - gh) / 2, gw, gh, vx, vy, vw, vh };
    }

    function renderCaptureGuide16x9() {
      const svg = document.getElementById('stage-svg');
      if (!svg) return;
      let layer = document.getElementById('layer-capture-guide');
      if (!layer) {
        layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        layer.id = 'layer-capture-guide';
        layer.setAttribute('pointer-events', 'none');
      }
      if (layer !== svg.lastElementChild) svg.appendChild(layer);    // always the topmost layer
      const show = captureSettings.showGuide16x9 && !isCaptureCleanView() && viewportDisplayMode !== 'plot2d';
      if (!show) { if (layer.innerHTML) layer.innerHTML = ''; return; }
      const { gx, gy, gw, gh, vx, vy, vw, vh } = getCaptureFrameRect();
      const ts = 0.9, tx = gx + gw * (1 - ts) / 2, ty = gy + gh * (1 - ts) / 2;
      const f = (n) => n.toFixed(1);
      const tick = 26;
      const corners = [[gx, gy, 1, 1], [gx + gw, gy, -1, 1], [gx, gy + gh, 1, -1], [gx + gw, gy + gh, -1, -1]]
        .map(([x, y, sx, sy]) => `M ${f(x + sx * 3)} ${f(y + sy * (tick + 3))} L ${f(x + sx * 3)} ${f(y + sy * 3)} L ${f(x + sx * (tick + 3))} ${f(y + sy * 3)}`).join(' ');
      layer.innerHTML = `
        <path d="M ${f(vx)} ${f(vy)} H ${f(vx + vw)} V ${f(vy + vh)} H ${f(vx)} Z M ${f(gx)} ${f(gy)} V ${f(gy + gh)} H ${f(gx + gw)} V ${f(gy)} Z"
          fill="rgba(20, 18, 16, 0.38)" fill-rule="evenodd" />
        <rect x="${f(gx + 1.5)}" y="${f(gy + 1.5)}" width="${f(gw - 3)}" height="${f(gh - 3)}" fill="none" stroke="#fde047" stroke-width="1.5" stroke-dasharray="7 5" opacity="0.9" vector-effect="non-scaling-stroke" />
        <rect x="${f(tx)}" y="${f(ty)}" width="${f(gw * ts)}" height="${f(gh * ts)}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2 6" opacity="0.55" vector-effect="non-scaling-stroke" />
        <path d="${corners}" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round" opacity="0.95" />
        <g transform="translate(${f(gx + 14)}, ${f(gy + 12)})">
          <rect x="0" y="0" width="148" height="22" rx="7" fill="rgba(35, 31, 32, 0.78)" stroke="#fde047" stroke-width="1.2" />
          <text x="74" y="15" fill="#fef9c3" font-size="12" font-weight="900" text-anchor="middle">🎬 16:9 (1920×1080)</text>
        </g>
      `;
    }

    // ---------------------------------------------------------------------------------
    // EDITOR OVERLAYS (floor level, under the actors): 0.5 m snap grid, previous-slide ghost
    // trail and the golden selection ring of the arrow-key target. Editor-only, never saved.
    // ---------------------------------------------------------------------------------
    const GHOST_TRAIL_COLORS = ['#f59e0b', '#38bdf8'];

    function buildSnapGridGuideSVG(s) {
      const { halfW, halfD } = getStageHalfDims(s);
      const lines = [];
      const seg = (x1, z1, x2, z2, major) => {
        const a = project3D(x1, 0, z1);
        const b = project3D(x2, 0, z2);
        lines.push(`<line x1="${a.screenX.toFixed(1)}" y1="${a.screenY.toFixed(1)}" x2="${b.screenX.toFixed(1)}" y2="${b.screenY.toFixed(1)}" stroke="#f59e0b" stroke-width="${major ? 1.4 : 0.8}" opacity="${major ? 0.42 : 0.24}" />`);
      };
      const nX = Math.floor(halfW / 0.5);
      for (let i = -nX; i <= nX; i++) seg(i * 0.5, -halfD, i * 0.5, halfD, i % 2 === 0);
      const nZ = Math.floor(halfD / 0.5);
      for (let i = -nZ; i <= nZ; i++) seg(-halfW, i * 0.5, halfW, i * 0.5, i % 2 === 0);
      return `<g class="snap-grid-guide">${lines.join('')}</g>`;
    }

    function buildSelectionRingSVG(s) {
      const id = editorState.selectedActorId;
      if (!id || !isSelectableIdPresent(s, id)) return '';
      const pos = getSelectableActorPos(s, id);
      if (!pos) return '';
      const isPawn = id === 'pawnA' || id === 'pawnB' || String(id).startsWith('xp-');
      const rx = isPawn ? 0.42 : id === 'table' ? 0.95 : 0.5;
      const { halfD } = getStageHalfDims(s);
      // build3DFloorEllipsePolygon takes rz in normalised depth units → true floor circle of radius rx (m)
      const ring = build3DFloorEllipsePolygon(pos.x, pos.z, rx, rx / halfD, 0, 36);
      const c = stageToScreen(pos.x, pos.z);
      const k = Math.max(0.6, Math.min(1.6, c.scale));
      const arm = 9 * k;
      return `
        <g class="actor-selection-ring">
          <polygon points="${ring}" fill="#f59e0b" fill-opacity="0.10" stroke="#231f20" stroke-width="${(4.2 * k).toFixed(1)}" stroke-opacity="0.35" />
          <polygon points="${ring}" fill="none" stroke="#f59e0b" stroke-width="${(2.6 * k).toFixed(1)}" stroke-dasharray="5 3" />
          <g stroke="#f59e0b" stroke-width="${(1.6 * k).toFixed(1)}" stroke-linecap="round">
            <line x1="${(c.screenX - arm).toFixed(1)}" y1="${c.screenY.toFixed(1)}" x2="${(c.screenX + arm).toFixed(1)}" y2="${c.screenY.toFixed(1)}" />
            <line x1="${c.screenX.toFixed(1)}" y1="${(c.screenY - arm * 0.55).toFixed(1)}" x2="${c.screenX.toFixed(1)}" y2="${(c.screenY + arm * 0.55).toFixed(1)}" />
          </g>
          <circle cx="${c.screenX.toFixed(1)}" cy="${c.screenY.toFixed(1)}" r="${(2.2 * k).toFixed(1)}" fill="#231f20" />
        </g>
      `;
    }

    // Previous slide (currentSlideIdx − 1) → current positions of A, B and same-id extra pawns
    function buildGhostTrailSVG(s) {
      if (!editorState.showGhostTrail || currentSlideIdx < 1) return '';
      const prev = slides[currentSlideIdx - 1]?.state;
      if (!prev) return '';
      const { halfD } = getStageHalfDims(s);
      const pairs = [
        { from: { x: prev.ax, z: prev.az }, to: { x: s.ax, z: s.az }, label: s.aName || '말 A' },
        { from: { x: prev.bx, z: prev.bz }, to: { x: s.bx, z: s.bz }, label: s.bName || '말 B' }
      ];
      (s.extraPawns || []).forEach(p => {
        const old = (prev.extraPawns || []).find(o => o.id === p.id);
        if (old) pairs.push({ from: { x: old.x, z: old.z }, to: { x: p.x, z: p.z }, label: p.name });
      });
      const prevNo = currentSlideIdx;    // 1-based number of the previous slide
      let out = '';
      pairs.forEach((pr, i) => {
        const { from, to } = pr;
        if (![from.x, from.z, to.x, to.z].every(Number.isFinite)) return;
        const distM = Math.hypot(to.x - from.x, (to.z - from.z) * halfD);
        if (distM < 0.15) return;
        const col = GHOST_TRAIL_COLORS[i % 2];
        const a = stageToScreen(from.x, from.z);
        const lerp = (t) => stageToScreen(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t);
        const tail = lerp(0.12);
        const head = lerp(0.86);
        const mid = lerp(0.5);
        const ang = Math.atan2(head.screenY - tail.screenY, head.screenX - tail.screenX);
        const hl = 13, hw = 7;
        const hx = head.screenX, hy = head.screenY;
        const p1 = `${(hx - hl * Math.cos(ang) + hw * Math.sin(ang)).toFixed(1)},${(hy - hl * Math.sin(ang) - hw * Math.cos(ang)).toFixed(1)}`;
        const p2 = `${(hx - hl * Math.cos(ang) - hw * Math.sin(ang)).toFixed(1)},${(hy - hl * Math.sin(ang) + hw * Math.cos(ang)).toFixed(1)}`;
        const ghostRing = build3DFloorEllipsePolygon(from.x, from.z, 0.34, 0.34 / halfD, 0, 28);
        const distText = `${distM.toFixed(1)}m`;
        out += `
          <g class="ghost-trail" opacity="0.92">
            <polygon points="${ghostRing}" fill="${col}" fill-opacity="0.12" stroke="${col}" stroke-width="2" stroke-dasharray="4 4" stroke-opacity="0.85" />
            <circle cx="${a.screenX.toFixed(1)}" cy="${a.screenY.toFixed(1)}" r="3.4" fill="${col}" />
            <line x1="${tail.screenX.toFixed(1)}" y1="${tail.screenY.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#231f20" stroke-width="5" stroke-opacity="0.25" stroke-linecap="round" />
            <line x1="${tail.screenX.toFixed(1)}" y1="${tail.screenY.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="${col}" stroke-width="3" stroke-dasharray="9 6" stroke-linecap="round" />
            <polygon points="${hx.toFixed(1)},${hy.toFixed(1)} ${p1} ${p2}" fill="${col}" stroke="#231f20" stroke-width="1.2" />
            <g transform="translate(${a.screenX.toFixed(1)}, ${(a.screenY + 18).toFixed(1)})">
              <rect x="-31" y="-9" width="62" height="16" rx="5" fill="#fffdf9" fill-opacity="0.9" stroke="${col}" stroke-width="1.6" stroke-dasharray="3 2" />
              <text x="0" y="3" fill="#44403c" font-size="9.5" font-weight="900" text-anchor="middle">👻 직전 #${prevNo}</text>
            </g>
            <g transform="translate(${mid.screenX.toFixed(1)}, ${(mid.screenY - 12).toFixed(1)})">
              <rect x="-24" y="-10" width="48" height="18" rx="6" fill="${col}" stroke="#231f20" stroke-width="1.6" />
              <text x="0" y="3.5" fill="#18181b" font-size="10.5" font-family="monospace" font-weight="900" text-anchor="middle">${distText}</text>
            </g>
          </g>
        `;
      });
      return out;
    }

    // Small floor triangle 0.42 m in front of each pawn, pointing along its bodyFacing
    function buildFacingFloorArrowsSVG(s) {
      const { halfD } = getStageHalfDims(s);
      const presenting = typeof isClean !== 'undefined' && isClean;
      const pawns = [
        { x: s.ax, z: s.az, f: s.aBodyFacing },
        { x: s.bx, z: s.bz, f: s.bBodyFacing },
        ...(s.extraPawns || []).map(p => ({ x: p.x, z: p.z, f: p.bodyFacing }))
      ];
      return pawns.map(p => {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return '';
        const th = (normalizeBodyFacing(p.f) * Math.PI) / 180;
        const dx = Math.sin(th), dz = Math.cos(th);           // world dir (x, z metres): 0° → +z (audience)
        const px = -dz, pz = dx;                               // perpendicular
        const cx = p.x, czM = p.z * halfD;
        const at = (along, side) => project3D(cx + dx * along + px * side, 0, czM + dz * along + pz * side);
        const tip = at(0.58, 0), l = at(0.42, 0.11), r = at(0.42, -0.11);
        const pts = [tip, l, r].map(q => `${q.screenX.toFixed(1)},${q.screenY.toFixed(1)}`).join(' ');
        return `<polygon points="${pts}" fill="#f59e0b" fill-opacity="${presenting ? 0.22 : 0.72}" stroke="#231f20" stroke-width="1.4" stroke-opacity="${presenting ? 0.2 : 0.75}" stroke-linejoin="round" />`;
      }).join('');
    }

    function buildEditorOverlaysSVG(s) {
      if (viewportDisplayMode === 'plot2d') return '';
      return `${editorState.gridSnap ? buildSnapGridGuideSVG(s) : ''}${buildGhostTrailSVG(s)}${buildFacingFloorArrowsSVG(s)}${buildSelectionRingSVG(s)}`;
    }

    // ---- 360° body view selection -------------------------------------------------------
    // |rel| ≤ 45 front · 45 < rel ≤ 135 right (if present) · −135 ≤ rel < −45 left (if present) · |rel| > 135 back
    // 8-view assets (turnaroundMode 8 or any 3/4 / back-diagonal view): front ≤ ±16°, 3/4 to ±58°,
    // side to ±115°, back-diagonal to ±157.5°, back beyond (0/45/90/135/180 all sit inside their own sector)
    function isPawnAsset8View(asset) {
      return !!asset && (asset.turnaroundMode === 8 || PAWN_DIAGONAL_VIEW_KINDS.some(k => asset.views?.[k]?.dataUrl));
    }

    function selectPawnBodyView8(asset, rel) {
      const has = (k) => !!asset.views?.[k]?.dataUrl;
      const a = Math.abs(rel);
      if (a <= SECTOR8_FRONT_MAX) return 'front';
      if (a > SECTOR8_BACKDIAG_MAX) return 'back';
      const R = rel > 0;
      const side = R ? 'right' : 'left';
      // past 58° the one-eye profile takes over at once (no lingering two-eye 3/4 face)
      if (a <= SECTOR8_QUARTER_MAX) { const k = R ? 'frontRight' : 'frontLeft'; return has(k) ? k : 'front'; }
      if (a <= SECTOR8_SIDE_MAX) return has(side) ? side : 'front';
      const k = R ? 'backRight' : 'backLeft';
      return has(k) ? k : 'back';
    }

    function selectPawnBodyView(asset, bodyFacing, camYaw = viewCam.yaw) {
      const rel = getPawnRelativeBodyAngle(bodyFacing, camYaw);
      if (isPawnAsset8View(asset)) return selectPawnBodyView8(asset, rel);
      // 1-image pawn: the front image (sphere → profile face) holds until 120°, then the wooden backplate
      if (asset && !asset.views?.left && !asset.views?.right) return Math.abs(rel) > SINGLE_IMAGE_BACK_DEG ? 'back' : 'front';
      if (Math.abs(rel) <= 45) return 'front';
      if (Math.abs(rel) > 135) return 'back';
      if (rel > 45) return asset?.views?.right ? 'right' : 'front';
      return asset?.views?.left ? 'left' : 'front';
    }

    // Face zones (relAngle = bodyFacing vs. camera, −180…180)
    const VECTOR_FRONT_MAX_DEG = 52;      // vector pawn: sphere ≤ 52° · profile ≤ 125° · hidden beyond
    const VECTOR_PROFILE_MAX_DEG = 125;
    const SINGLE_IMAGE_PROFILE_DEG = 58;  // 1-image custom pawn: sphere ≤ 58° · profile ≤ 120° · backplate beyond
    const SINGLE_IMAGE_BACK_DEG = 120;
    // View-switch face anchors relative to the front faceX (faceY / faceScale never change)
    const QUARTER_FACE_DX = 13.0;            // 3/4: face centre sits on the true 45° axis of the head (front X ± 13)
    const QUARTER_FACE_DX_MAX = 18;          // 3/4 anchor never further than ±18 from the front X
    const SIDE_FACE_DX = 13;                 // profile: stored per-view X, else ±13 …
    const SIDE_FACE_DX_MIN = 10;             // … always kept within ±10…24 of the front X
    const SIDE_FACE_DX_MAX = 24;
    // 8-view sector edges (|relAngle|): front ≤ 16 · 3/4 ≤ 58 · side ≤ 115 · back-diagonal ≤ 157.5 · back
    const SECTOR8_FRONT_MAX = 16;
    const SECTOR8_QUARTER_MAX = 58;
    const SECTOR8_SIDE_MAX = 115;
    const SECTOR8_BACKDIAG_MAX = 157.5;

    const clampDeg = (v, lim) => Math.max(-lim, Math.min(lim, v));

    // ---- Manual fixed gaze (camera independent) --------------------------------------
    // The eyes only ever move by the pawn's own gaze setting — never by camera yaw / relAngle.
    const MANUAL_GAZE_X_PX = 6.5;
    const MANUAL_GAZE_Y_PX = 4.8;
    const MANUAL_GAZE_DIAG = 0.72;
    const MANUAL_GAZE_VECTORS = {
      front: [0, 0], center: [0, 0],
      left: [-MANUAL_GAZE_X_PX, 0], right: [MANUAL_GAZE_X_PX, 0],
      up: [0, -MANUAL_GAZE_Y_PX], down: [0, MANUAL_GAZE_Y_PX],
      upLeft: [-MANUAL_GAZE_X_PX * MANUAL_GAZE_DIAG, -MANUAL_GAZE_Y_PX * MANUAL_GAZE_DIAG],
      upRight: [MANUAL_GAZE_X_PX * MANUAL_GAZE_DIAG, -MANUAL_GAZE_Y_PX * MANUAL_GAZE_DIAG],
      downLeft: [-MANUAL_GAZE_X_PX * MANUAL_GAZE_DIAG, MANUAL_GAZE_Y_PX * MANUAL_GAZE_DIAG],
      downRight: [MANUAL_GAZE_X_PX * MANUAL_GAZE_DIAG, MANUAL_GAZE_Y_PX * MANUAL_GAZE_DIAG]
    };
    function getManualFixedGazeVector(gaze) {
      const v = MANUAL_GAZE_VECTORS[gaze];     // 'auto', 'back', unknown → dead-centre front
      return v ? { x: v[0], y: v[1] } : { x: 0, y: 0 };
    }

    // Side profiles: minimal horizontal travel (the eye never slides toward the back of the head)
    const PROFILE_GAZE_Y_PX = 2.6;
    function getProfileFixedGazeVector(gaze) {
      const v = getManualFixedGazeVector(gaze);
      return {
        x: Math.max(-1.5, Math.min(1.5, v.x * 0.22)),
        y: v.y < 0 ? -PROFILE_GAZE_Y_PX : v.y > 0 ? PROFILE_GAZE_Y_PX : 0
      };
    }

    function getProfileParams(rel) {
      const dir = rel >= 0 ? 1 : -1;
      return { profileDir: dir, profileDelta: clampDeg(rel - dir * 90, 45) };
    }

    function getPawnBodyFacingForItem(state, item) {
      return item.extraRef ? item.extraRef.bodyFacing : state[`${item.pawnKey}BodyFacing`];
    }

    function renderTopDownMinimap(s, isWhiteMode) {
      const miniContent = document.getElementById('minimap-content');
      const miniSummary = document.getElementById('minimap-light-summary');
      if (!miniContent) return;

      const dims = getStageHalfDims(s);
      const toMini = (x, z) => ({
        mx: 105 + (x / dims.halfW) * 86,
        my: 72 + z * 54
      });

      let html = `
        <line x1="76" y1="18" x2="76" y2="126" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2 2" />
        <line x1="134" y1="18" x2="134" y2="126" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2 2" />
      `;

      if (s.tableOn) {
        const tp = toMini(s.tableX ?? 0, s.tableZ ?? 0.32);
        html += `<rect x="${(tp.mx - 14).toFixed(1)}" y="${(tp.my - 6).toFixed(1)}" width="28" height="12" rx="2" fill="#b45309" stroke="#231f20" stroke-width="1.2" />`;
      }

      if (!isWhiteMode && Array.isArray(s.lights)) {
        s.lights.forEach(fix => {
          if (!isFixtureActive(fix)) return;
          const rt = getAnimatedFixtureRuntime(fix, s);
          const src3D = computeFixture3DStageSource(fix, s);
          const sp = toMini(src3D.lx, src3D.lz);
          const fp = toMini(rt.targX, rt.targZ);
          const col = rt.color || '#f59e0b';
          const { rxM } = getFixtureBeamRadiiMeters(fix, 1.0, s);
          const miniPoolR = Math.max(5, Math.min(26, (rxM / dims.halfW) * 86));

          html += `
            <line x1="${sp.mx.toFixed(1)}" y1="${sp.my.toFixed(1)}" x2="${fp.mx.toFixed(1)}" y2="${fp.my.toFixed(1)}" stroke="${col}" stroke-width="1.8" stroke-dasharray="3 2" opacity="0.85" />
            <circle cx="${fp.mx.toFixed(1)}" cy="${fp.my.toFixed(1)}" r="${miniPoolR.toFixed(1)}" fill="${col}" opacity="0.28" />
            <circle cx="${sp.mx.toFixed(1)}" cy="${sp.my.toFixed(1)}" r="3.5" fill="${col}" stroke="#18181b" stroke-width="1.1" />
          `;
        });
      }

      const pA = toMini(s.ax, s.az);
      const pB = toMini(s.bx, s.bz);
      // Facing wedge in front of each dot (plan view: audience at the bottom, 0° points down)
      const miniArrow = (pm, facing) => {
        const th = (normalizeBodyFacing(facing) * Math.PI) / 180;
        let ux = Math.sin(th) * (86 / dims.halfW);
        let uy = Math.cos(th) * (54 / dims.halfD);
        const len = Math.hypot(ux, uy) || 1;
        ux /= len; uy /= len;
        const tip = { x: pm.mx + ux * 12.5, y: pm.my + uy * 12.5 };
        const bx = pm.mx + ux * 6.5, by = pm.my + uy * 6.5;
        return `<polygon points="${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${(bx - uy * 4).toFixed(1)},${(by + ux * 4).toFixed(1)} ${(bx + uy * 4).toFixed(1)},${(by - ux * 4).toFixed(1)}" fill="#231f20" stroke="#fde047" stroke-width="0.8" />`;
      };
      // Custom sticker props: billboards = small squares; 3D panels = a board line at their yaw with a tick on
      // the sticker side (gold when selected)
      const miniHalfD = getStageHalfDims(s).halfD;
      (s.customProps || []).forEach(cp => {
        const asset = globalPropLibrary[cp.assetId];
        if (!asset) return;
        const pm = toMini(cp.x, cp.z);
        const sel = editorState.selectedActorId === cp.id;
        const col = sel ? '#f59e0b' : '#18181b';
        if (cp.mode === 'panel') {
          const hw = PANEL_HALF_W_PER_ASPECT * cp.scale * (asset.aspect || 1);
          const yr = ((cp.yaw || 0) * Math.PI) / 180;
          const a = toMini(cp.x - Math.cos(yr) * hw, cp.z + (Math.sin(yr) * hw) / miniHalfD);
          const b = toMini(cp.x + Math.cos(yr) * hw, cp.z - (Math.sin(yr) * hw) / miniHalfD);
          const f = toMini(cp.x + Math.sin(yr) * 0.35, cp.z + (Math.cos(yr) * 0.35) / miniHalfD);
          html += `<line x1="${a.mx.toFixed(1)}" y1="${a.my.toFixed(1)}" x2="${b.mx.toFixed(1)}" y2="${b.my.toFixed(1)}" stroke="${sel ? '#f59e0b' : '#9e6b3b'}" stroke-width="${sel ? 4 : 3.2}" stroke-linecap="round" />`;
          html += `<line x1="${a.mx.toFixed(1)}" y1="${a.my.toFixed(1)}" x2="${b.mx.toFixed(1)}" y2="${b.my.toFixed(1)}" stroke="${col}" stroke-width="0.9" stroke-linecap="round" />`;
          html += `<line x1="${pm.mx.toFixed(1)}" y1="${pm.my.toFixed(1)}" x2="${f.mx.toFixed(1)}" y2="${f.my.toFixed(1)}" stroke="${col}" stroke-width="1.2" />`;
        } else {
          html += `<rect x="${(pm.mx - 3.5).toFixed(1)}" y="${(pm.my - 3.5).toFixed(1)}" width="7" height="7" rx="1.2" fill="#fef3c7" stroke="${col}" stroke-width="${sel ? 2 : 1.2}" />`;
        }
      });
      html += miniArrow(pA, s.aBodyFacing) + miniArrow(pB, s.bBodyFacing);
      (s.extraPawns || []).forEach(p => { html += miniArrow(toMini(p.x, p.z), p.bodyFacing); });
      html += `
        <line x1="${pA.mx.toFixed(1)}" y1="${pA.my.toFixed(1)}" x2="${pB.mx.toFixed(1)}" y2="${pB.my.toFixed(1)}" stroke="#a8a29e" stroke-width="1.2" stroke-dasharray="2 2" />
        <circle cx="${pA.mx.toFixed(1)}" cy="${pA.my.toFixed(1)}" r="6" fill="${s.aCoat || '#e11d48'}" stroke="#18181b" stroke-width="1.4" />
        <text x="${pA.mx.toFixed(1)}" y="${(pA.my + 2.5).toFixed(1)}" fill="#ffffff" font-size="7" font-weight="900" text-anchor="middle">A</text>
        <circle cx="${pB.mx.toFixed(1)}" cy="${pB.my.toFixed(1)}" r="6" fill="${s.bCoat || '#0284c7'}" stroke="#18181b" stroke-width="1.4" />
        <text x="${pB.mx.toFixed(1)}" y="${(pB.my + 2.5).toFixed(1)}" fill="#ffffff" font-size="7" font-weight="900" text-anchor="middle">B</text>
      `;
      (s.extraPawns || []).forEach(p => {
        const pm = toMini(p.x, p.z);
        html += `
          <circle cx="${pm.mx.toFixed(1)}" cy="${pm.my.toFixed(1)}" r="5.2" fill="${p.coat || '#eab308'}" stroke="#18181b" stroke-width="1.3" />
          <text x="${pm.mx.toFixed(1)}" y="${(pm.my + 2.3).toFixed(1)}" fill="#ffffff" font-size="6.2" font-weight="900" text-anchor="middle">${escapePawnLabelText(getPawnShortTag(p.name))}</text>
        `;
      });

      miniContent.innerHTML = html;

      if (miniSummary) {
        if (isWhiteMode) {
          miniSummary.innerHTML = `☀️ <b>흰색 바탕 (${dims.width.toFixed(1)}×${dims.depth.toFixed(1)}m)</b> · <b>[B]</b>키 암전 전환`;
        } else {
          const activeList = (s.lights || []).filter(isFixtureActive);
          if (activeList.length === 0) {
            miniSummary.innerHTML = `🌑 켜진 조명이 없습니다.`;
          } else {
            const preview = activeList.slice(0, 3).map((f, i) => `<b>${escHtml((f.name || `Ch.${i + 1}`).slice(0, 8))}</b>`).join(' · ');
            const extra = activeList.length > 3 ? ` 외 ${activeList.length - 3}대` : '';
            miniSummary.innerHTML = `💡 활성 ${activeList.length}대: ${preview}${extra}`;
          }
        }
      }
    }

   
