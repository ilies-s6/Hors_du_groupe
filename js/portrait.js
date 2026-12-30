/* Portraits détaillés (boîte de dialogue, carnet, téléphone, bilan).
   Le personnage est dessiné en buste, de face, dans un carré de 100 × 100 unités,
   avec un vrai visage : forme de la mâchoire, yeux (iris, paupières, cils), sourcils,
   nez, lèvres, oreilles, cheveux mèche par mèche, vêtements avec plis et ombres.
   Tout vient des mêmes réglages que le personnage sur la carte :
   look (peau, cheveux, yeux, barbe), outfit (haut, sac, accessoires) et l'humeur (mood). */
(function (C) {
  /* ---------- Couleurs ---------- */
  function rgb(c) {
    if (!c) return [128, 128, 128];
    if (c[0] === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      var n = parseInt(c.slice(1, 7), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var m = c.match(/\d+/g); return m ? [+m[0], +m[1], +m[2]] : [128, 128, 128];
  }
  function mix(a, b, k) {
    var x = rgb(a), y = rgb(b);
    return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * k) + ',' + Math.round(x[1] + (y[1] - x[1]) * k) + ',' + Math.round(x[2] + (y[2] - x[2]) * k) + ')';
  }
  function lit(c, k) { return mix(c, '#ffffff', k); }
  function dark(c, k) { return mix(c, '#1a1014', k); }
  function rgba(c, a) { var x = rgb(c); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }

  /* ---------- Formes ---------- */
  function P(ctx, pts, close) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    if (close !== false) ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
  function lin(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g;
  }
  function rad(ctx, x, y, r0, r1, stops) {
    var g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g;
  }
  function stroke(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  function rnd(i, k) { var h = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return h - Math.floor(h); }

  // Contour du visage (front, tempes, pommettes, mâchoire, menton)
  function facePath(ctx, wide) {
    var w = wide || 0;
    ctx.beginPath();
    ctx.moveTo(50, 21);
    ctx.bezierCurveTo(61 + w, 21, 69.5 + w, 29, 69.5 + w, 42);
    ctx.bezierCurveTo(69.5 + w, 52, 67.5 + w, 59, 62 + w * 0.6, 65.5);
    ctx.bezierCurveTo(58, 69.5, 54, 71.5, 50, 71.5);
    ctx.bezierCurveTo(46, 71.5, 42, 69.5, 38 - w * 0.6, 65.5);
    ctx.bezierCurveTo(32.5 - w, 59, 30.5 - w, 52, 30.5 - w, 42);
    ctx.bezierCurveTo(30.5 - w, 29, 39 - w, 21, 50, 21);
    ctx.closePath();
  }

  /* ---------- Humeurs ---------- */
  var MOODS = {
    //            ouverture des yeux (haut, bas), paupière, sourcils (intérieur, extérieur), bouche
    neutral:   { top: 3.1, bot: 2.2, lid: 0.15, bIn: 0, bOut: 0, mouth: 'neutral' },
    happy:     { top: 2.6, bot: 1.1, lid: 0.1, bIn: -0.6, bOut: -0.4, mouth: 'smile', cheek: 1 },
    sad:       { top: 2.6, bot: 2.2, lid: 0.35, bIn: -2.2, bOut: 0.9, mouth: 'sad', tilt: 1 },
    angry:     { top: 2.4, bot: 2.0, lid: 0.35, bIn: 2.2, bOut: -0.8, mouth: 'tight' },
    worried:   { top: 3.2, bot: 2.2, lid: 0.1, bIn: -2.0, bOut: 0.4, mouth: 'worried', tilt: 0.5 },
    smug:      { top: 2.2, bot: 1.8, lid: 0.5, bIn: 0.6, bOut: -1.2, mouth: 'smirk' },
    surprised: { top: 3.9, bot: 2.6, lid: 0, bIn: -2.4, bOut: -2.0, mouth: 'o' },
    shy:       { top: 2.6, bot: 1.8, lid: 0.3, bIn: -1.2, bOut: 0.3, mouth: 'shy', blush: 1, gaze: [1.2, 0.9] }
  };

  /* ---------- Cheveux ---------- */
  function hairGrad(ctx, col) {
    return lin(ctx, 30, 14, 70, 60, [[0, lit(col, 0.18)], [0.45, col], [1, dark(col, 0.35)]]);
  }
  /* Cheveux mèche par mèche : des centaines de traits fins qui vont d'une ligne de départ
     (pts[0..3], la raie ou le haut du crâne) à une ligne d'arrivée (pts[4..7], le bord de
     la coiffure), avec des pointes qui dépassent un peu : pas de bord net « en casque ». */
  function strands(ctx, col, pts, n, seed) {
    var N = n * 26, deep = dark(col, 0.45), light = lit(col, 0.35), shine = lit(col, 0.6);
    for (var i = 0; i < N; i++) {
      var k = rnd(i, seed), k2 = Math.min(1, Math.max(0, k + (rnd(i, seed + 1) - 0.5) * 0.08));
      var x0 = pts[0] + (pts[2] - pts[0]) * k + (rnd(i, seed + 2) - 0.5) * 3, y0 = pts[1] + (pts[3] - pts[1]) * k + (rnd(i, seed + 3) - 0.5) * 2;
      var x1 = pts[4] + (pts[6] - pts[4]) * k2, y1 = pts[5] + (pts[7] - pts[5]) * k2;
      var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1, over = 0.2 + rnd(i, seed + 4) * (seed === 1 || seed === 5 ? 0.9 : 1.8);
      x1 += dx / d * over; y1 += dy / d * over;
      var mx = (x0 + x1) / 2 + (rnd(i, seed + 5) - 0.5) * 3 - dy / d * 1.2, my = (y0 + y1) / 2 + dx / d * 1.2;
      var r = rnd(i, seed + 6), band = Math.abs(my - 25) < 4 ? 1 : 0;
      ctx.strokeStyle = r < 0.45 ? rgba(deep, 0.55) : r < 0.85 ? rgba(col, 0.6) : rgba(band ? shine : light, band ? 0.7 : 0.5);
      ctx.lineWidth = 0.22 + rnd(i, seed + 7) * 0.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
    }
  }
  function hairBack(ctx, L) {
    var h = L.hair || {}, st = h.style || 'short', col = h.color || '#3b2a20';
    ctx.fillStyle = lin(ctx, 0, 20, 0, 100, [[0, col], [1, dark(col, 0.3)]]);
    if (st === 'long') {
      ctx.beginPath(); ctx.moveTo(28, 40); ctx.bezierCurveTo(24, 62, 22, 84, 24, 100); ctx.lineTo(76, 100);
      ctx.bezierCurveTo(78, 84, 76, 62, 72, 40); ctx.closePath(); ctx.fill();
    } else if (st === 'bob') {
      ctx.beginPath(); ctx.moveTo(28, 38); ctx.bezierCurveTo(25, 52, 25, 66, 29, 74); ctx.lineTo(71, 74);
      ctx.bezierCurveTo(75, 66, 75, 52, 72, 38); ctx.closePath(); ctx.fill();
    } else if (st === 'afro') {
      ctx.fillStyle = rad(ctx, 44, 32, 4, 34, [[0, lit(col, 0.12)], [1, dark(col, 0.25)]]);
      ell(ctx, 50, 38, 31, 28); ctx.fill();
      for (var i = 0; i < 70; i++) { var a = rnd(i, 3) * Math.PI * 2, r = 22 + rnd(i, 4) * 9; ell(ctx, 50 + Math.cos(a) * r, 38 + Math.sin(a) * r * 0.9, 2.2, 2.2); ctx.fillStyle = rgba(i % 2 ? lit(col, 0.2) : dark(col, 0.3), 0.5); ctx.fill(); }
    } else if (st === 'braids') {
      [-1, 1].forEach(function (s) {
        for (var j = 0; j < 9; j++) {
          var x = 50 + s * (21 + j * 0.6), y = 54 + j * 5.2;
          ell(ctx, x, y, 3.4, 3, s * 0.5); ctx.fillStyle = lin(ctx, x - 3, y - 3, x + 3, y + 3, [[0, lit(col, 0.25)], [1, dark(col, 0.3)]]); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x - 3, y - 0.5); ctx.quadraticCurveTo(x, y + 1.5, x + 3, y - 0.5); stroke(ctx, rgba(dark(col, 0.5), 0.6), 0.6);
        }
      });
    } else if (st === 'ponytail') {
      ctx.beginPath(); ctx.moveTo(66, 30); ctx.bezierCurveTo(80, 34, 82, 56, 76, 72); ctx.bezierCurveTo(74, 60, 72, 46, 64, 38); ctx.closePath(); ctx.fill();
    } else if (st === 'bun') {
      ctx.fillStyle = rad(ctx, 47, 11, 1, 10, [[0, lit(col, 0.25)], [1, dark(col, 0.2)]]);
      ell(ctx, 50, 14, 9, 7.5); ctx.fill();
      ctx.beginPath(); ctx.arc(50, 14, 5.5, 3.6, 5.8); stroke(ctx, rgba(dark(col, 0.4), 0.5), 0.6);
    }
  }
  function hairFront(ctx, L) {
    var h = L.hair || {}, st = h.style || 'short', col = h.color || '#3b2a20';
    if (st === 'bald') {
      // crâne dégarni : un peu de cheveux sur les côtés, reflet sur le haut
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(50 + s * 19.5, 33); ctx.bezierCurveTo(50 + s * 21.5, 38, 50 + s * 21, 44, 50 + s * 19.6, 48);
        ctx.lineTo(50 + s * 18.4, 46); ctx.bezierCurveTo(50 + s * 19, 41, 50 + s * 19, 37, 50 + s * 17.5, 34); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      });
      ell(ctx, 44, 27, 6, 3, -0.3); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
      return;
    }
    ctx.fillStyle = hairGrad(ctx, col);
    if (st === 'buzz') {
      ctx.save(); facePath(ctx, 0.6); ctx.clip();
      ctx.beginPath(); ctx.moveTo(29, 40); ctx.bezierCurveTo(30, 22, 42, 18.5, 50, 18.5); ctx.bezierCurveTo(58, 18.5, 70, 22, 71, 40);
      ctx.bezierCurveTo(66, 33, 60, 30.5, 50, 30.5); ctx.bezierCurveTo(40, 30.5, 34, 33, 29, 40); ctx.closePath();
      ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
      for (var i = 0; i < 160; i++) { ell(ctx, 30 + rnd(i, 9) * 40, 19 + rnd(i, 10) * 14, 0.35, 0.35); ctx.fillStyle = rgba(dark(col, 0.5), 0.5); ctx.fill(); }
      ctx.restore();
      return;
    }
    if (st === 'curly' || st === 'afro') {
      var rows = st === 'afro' ? [[24, 40], [20, 32], [16, 22], [11, 14]] : [[21.5, 40], [18.5, 32], [14.5, 24], [10, 14]];
      ctx.beginPath(); ctx.moveTo(29, 42); ctx.bezierCurveTo(28, 22, 40, 15, 50, 15); ctx.bezierCurveTo(60, 15, 72, 22, 71, 42);
      ctx.bezierCurveTo(66, 33, 58, 30, 50, 31); ctx.bezierCurveTo(42, 30, 34, 33, 29, 42); ctx.closePath(); ctx.fill();
      var n = 0;
      rows.forEach(function (rw, ri) {
        for (var a = 0; a <= 1.0001; a += 1 / (rw[1] / 2.2)) {
          var ang = Math.PI * (1.02 + a * 0.96) + (rnd(n, 6) - 0.5) * 0.08, x = 50 + Math.cos(ang) * rw[0] + (rnd(n, 7) - 0.5) * 2, y = 38 + Math.sin(ang) * (rw[0] * 0.95) + ri * 2.5 + (rnd(n, 8) - 0.5) * 2;
          var r = 2.4 + rnd(n, 5) * 1.6;
          ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.4, 0.2, r, [[0, lit(col, 0.18)], [0.75, col], [1, dark(col, 0.3)]]);
          ell(ctx, x, y, r, r * 0.9, rnd(n, 9) * 3); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y, r * 0.55, 3.4, 5.6); stroke(ctx, rgba(dark(col, 0.45), 0.4), 0.5); n++;
        }
      });
      return;
    }
    // calotte commune
    ctx.beginPath();
    ctx.moveTo(29, 46); ctx.bezierCurveTo(26.5, 26, 38, 16, 50, 16); ctx.bezierCurveTo(62, 16, 73.5, 26, 71, 46);
    if (st === 'short') {
      ctx.bezierCurveTo(69.5, 38, 68, 33, 64, 31); ctx.bezierCurveTo(60, 33.5, 54, 32, 51, 30.5);
      ctx.bezierCurveTo(47, 33.5, 40, 34, 36, 31.5); ctx.bezierCurveTo(32.5, 34, 30.5, 39, 29, 46);
    } else if (st === 'fringe') {
      ctx.bezierCurveTo(70, 40, 68.5, 35.5, 66, 33); ctx.bezierCurveTo(58, 35, 48, 39, 38, 38.5);
      ctx.bezierCurveTo(34.5, 39.5, 31, 42, 29, 46);
    } else {
      // raie au milieu
      ctx.bezierCurveTo(67, 31, 60, 23.5, 50.5, 21.5); ctx.bezierCurveTo(40, 23.5, 33, 31, 29, 46);
    }
    ctx.closePath(); ctx.fill();
    if (st === 'short') { strands(ctx, col, [40, 21, 60, 21, 35, 32, 64, 31], 12, 1); strands(ctx, col, [32, 30, 68, 30, 31, 42, 69, 42], 5, 5); }
    else if (st === 'fringe') strands(ctx, col, [40, 16, 70, 24, 36, 39, 67, 34], 16, 2);
    else {
      strands(ctx, col, [50, 18, 50, 18, 31, 42, 46, 25], 8, 3);
      strands(ctx, col, [50, 18, 50, 18, 69, 42, 54, 25], 8, 4);
    }
    if (st !== 'short' && st !== 'fringe') {
      // mèches qui encadrent le visage
      if (st === 'long' || st === 'bob' || st === 'braids') [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(50 + s * 21, 38); ctx.bezierCurveTo(50 + s * 23, 50, 50 + s * 23, st === 'long' ? 70 : 60, 50 + s * (st === 'bob' ? 22 : 20), st === 'long' ? 84 : st === 'bob' ? 70 : 58);
        ctx.lineTo(50 + s * 17.5, st === 'long' ? 70 : 58); ctx.bezierCurveTo(50 + s * 19, 52, 50 + s * 19, 44, 50 + s * 18, 38); ctx.closePath();
        ctx.fillStyle = lin(ctx, 50 + s * 18, 38, 50 + s * 22, 80, [[0, col], [1, dark(col, 0.3)]]); ctx.fill();
      });
    }
  }

  /* ---------- Visage ---------- */
  function eye(ctx, x, y, s, m, L, blink, gaze) {
    var top = (blink ? 0.3 : m.top) * 0.85, bot = (blink ? 0.3 : m.bot) * 0.85, w = 4.1;
    var flick = /long|bob|ponytail|bun|braids/.test((L.hair && L.hair.style) || '');
    var tilt = (m.tilt || 0) * s;   // coin extérieur qui tombe (tristesse)
    var irisCol = L.eyes || '#5a3b28', skin = L.skin || '#e8b896';
    // creux de l'œil
    ell(ctx, x, y - 1, w + 1.6, top + 2.2); ctx.fillStyle = rgba(dark(skin, 0.5), 0.10); ctx.fill();
    // forme en amande
    ctx.beginPath();
    ctx.moveTo(x - w * s, y + tilt * 0.4);
    ctx.bezierCurveTo(x - w * 0.5 * s, y - top, x + w * 0.5 * s, y - top, x + w * s, y - 0.4 - tilt * 0.6);
    ctx.bezierCurveTo(x + w * 0.5 * s, y + bot, x - w * 0.5 * s, y + bot, x - w * s, y + tilt * 0.4);
    ctx.closePath();
    if (!blink) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#f4efe9'; ctx.fillRect(x - 6, y - 5, 12, 10);
      var gx = x + (gaze ? gaze[0] : 0), gy = y + (gaze ? gaze[1] : 0) + 0.2;
      ctx.fillStyle = rad(ctx, gx, gy, 0.3, 2.5, [[0, lit(irisCol, 0.25)], [0.7, irisCol], [1, dark(irisCol, 0.5)]]);
      ell(ctx, gx, gy, 2.05, 2.1); ctx.fill();
      ell(ctx, gx, gy, 0.9, 0.9); ctx.fillStyle = '#120c0c'; ctx.fill();
      ell(ctx, gx + 0.7, gy - 0.8, 0.42, 0.42); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
      // ombre de la paupière supérieure
      ctx.fillStyle = lin(ctx, 0, y - top, 0, y - top + 2.2, [[0, 'rgba(60,30,30,0.35)'], [1, 'rgba(60,30,30,0)']]);
      ctx.fillRect(x - 6, y - 5, 12, 5);
      // paupière qui descend (fatigue, méfiance)
      if (m.lid > 0.15) { ctx.fillStyle = skin; ctx.fillRect(x - 6, y - 6, 12, 6 - (top + bot) * (1 - m.lid) * 0.9 + top - 2.2); }
      ctx.restore();
    }
    // trait de la paupière supérieure et cils
    ctx.beginPath(); ctx.moveTo(x - w * s, y + tilt * 0.4);
    ctx.bezierCurveTo(x - w * 0.5 * s, y - top, x + w * 0.5 * s, y - top, x + w * s, y - 0.4 - tilt * 0.6);
    stroke(ctx, '#2a1a18', blink ? 0.9 : 0.85);
    if (!blink) {
      if (flick) { ctx.beginPath(); ctx.moveTo(x + w * s, y - 0.4 - tilt * 0.6); ctx.lineTo(x + (w + 0.9) * s, y - 1.1 - tilt * 0.6); stroke(ctx, '#2a1a18', 0.6); }
      // pli de la paupière
      ctx.beginPath(); ctx.moveTo(x - w * 0.7 * s, y - top - 1.1); ctx.quadraticCurveTo(x, y - top - 2.4, x + w * 0.8 * s, y - top - 0.9 - tilt * 0.4);
      stroke(ctx, rgba(dark(skin, 0.45), 0.35), 0.6);
      // paupière inférieure
      ctx.beginPath(); ctx.moveTo(x - w * 0.6 * s, y + bot * 0.8); ctx.quadraticCurveTo(x, y + bot + 0.5, x + w * 0.7 * s, y + bot * 0.6);
      stroke(ctx, rgba(dark(skin, 0.35), 0.35), 0.5);
    }
  }
  function brow(ctx, x, y, s, m, col) {
    // s = -1 pour le sourcil gauche : son bout intérieur est vers le centre du visage
    var xi = x - s * 4.6, xo = x + s * 5.4;
    var yi = y + m.bIn, yo = y + 0.8 + m.bOut, ym = y - 1.4 + (m.bIn + m.bOut) * 0.3;
    ctx.beginPath(); ctx.moveTo(xi, yi + 0.6);
    ctx.quadraticCurveTo(x, ym - 0.6, xo, yo);
    ctx.quadraticCurveTo(x, ym + 0.9, xi, yi + 1.9);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  function nose(ctx, skin) {
    var sh = rgba(dark(skin, 0.5), 0.28);
    ctx.beginPath(); ctx.moveTo(52.2, 46.5); ctx.bezierCurveTo(53.6, 50.5, 54.4, 54, 54, 56.2); stroke(ctx, rgba(dark(skin, 0.4), 0.18), 1.6);
    ctx.beginPath(); ctx.moveTo(46.2, 56.6); ctx.bezierCurveTo(46.6, 58.5, 49, 58.9, 50, 58.4); ctx.bezierCurveTo(51, 58.9, 53.4, 58.5, 53.8, 56.6);
    stroke(ctx, sh, 0.8);
    ell(ctx, 47.8, 57.7, 1.1, 0.6, 0.3); ctx.fillStyle = rgba(dark(skin, 0.6), 0.45); ctx.fill();
    ell(ctx, 52.2, 57.7, 1.1, 0.6, -0.3); ctx.fill();
    ell(ctx, 50, 55.6, 1.8, 1.2); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  }
  function mouth(ctx, kind, skin, talk) {
    var lip = mix(skin, '#b8505a', 0.45), lipD = dark(lip, 0.25), line = dark(lip, 0.55);
    var y = 64;
    if (talk && kind === 'neutral') kind = 'talk';
    if (kind === 'smile') {
      ctx.beginPath(); ctx.moveTo(43.5, y - 1.2); ctx.quadraticCurveTo(50, y + 0.4, 56.5, y - 1.2); ctx.quadraticCurveTo(50, y + 6, 43.5, y - 1.2); ctx.closePath();
      ctx.fillStyle = '#5a2224'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#f7f3ee'; ctx.fillRect(43, y - 1.5, 14, 2.3); ctx.restore();
      ctx.beginPath(); ctx.moveTo(43.5, y - 1.2); ctx.quadraticCurveTo(50, y + 6, 56.5, y - 1.2); stroke(ctx, lipD, 1.1);
      ctx.beginPath(); ctx.moveTo(42.5, y - 2); ctx.quadraticCurveTo(43.2, y - 0.6, 43.5, y - 1.2); stroke(ctx, rgba(dark(skin, 0.5), 0.4), 0.6);
      ctx.beginPath(); ctx.moveTo(57.5, y - 2); ctx.quadraticCurveTo(56.8, y - 0.6, 56.5, y - 1.2); stroke(ctx, rgba(dark(skin, 0.5), 0.4), 0.6);
      return;
    }
    if (kind === 'o') {
      ell(ctx, 50, y + 0.6, 2.4, 3); ctx.fillStyle = '#4a1c1e'; ctx.fill(); stroke(ctx, lipD, 1.2); return;
    }
    if (kind === 'talk') {
      ctx.beginPath(); ctx.moveTo(45.5, y - 0.4); ctx.quadraticCurveTo(50, y - 1.2, 54.5, y - 0.4); ctx.quadraticCurveTo(50, y + 3, 45.5, y - 0.4); ctx.closePath();
      ctx.fillStyle = '#5a2224'; ctx.fill(); stroke(ctx, lipD, 0.8); return;
    }
    var c = { neutral: [0, 0, 0], sad: [1.4, 1.4, 0], tight: [0.5, 0.5, -0.4], worried: [0.6, -0.2, 0.3], smirk: [0.2, -1.6, 0], shy: [-0.5, -0.5, 0] }[kind] || [0, 0, 0];
    var lx = kind === 'tight' ? 44.8 : 43.6, rx = kind === 'tight' ? 55.2 : 56.4;
    // lèvre supérieure
    ctx.beginPath(); ctx.moveTo(lx, y + c[0]); ctx.bezierCurveTo(46.5, y - 1.8, 48.5, y - 2, 50, y - 1.2); ctx.bezierCurveTo(51.5, y - 2, 53.5, y - 1.8, rx, y + c[1]);
    ctx.quadraticCurveTo(50, y + c[2] + 0.4, lx, y + c[0]); ctx.closePath(); ctx.fillStyle = lipD; ctx.fill();
    // lèvre inférieure
    ctx.beginPath(); ctx.moveTo(lx + 0.8, y + c[0] + 0.2); ctx.quadraticCurveTo(50, y + c[2] + 0.4, rx - 0.8, y + c[1] + 0.2);
    ctx.quadraticCurveTo(50, y + 3.4 + c[2] - (kind === 'tight' ? 1.4 : 0), lx + 0.8, y + c[0] + 0.2); ctx.closePath(); ctx.fillStyle = lip; ctx.fill();
    ell(ctx, 50, y + 1.6, 2, 0.6); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(lx, y + c[0]); ctx.quadraticCurveTo(50, y + c[2] + 0.5, rx, y + c[1]); stroke(ctx, line, 0.7);
    // ombre sous la lèvre
    ctx.beginPath(); ctx.moveTo(47, y + 4.6); ctx.quadraticCurveTo(50, y + 5.4, 53, y + 4.6); stroke(ctx, rgba(dark(skin, 0.5), 0.2), 1);
  }

  /* ---------- Buste et vêtements ---------- */
  function body(ctx, o, L) {
    var main = o.main || '#5b7db1', trim = o.trim || '#ffffff', top = o.top || 'tshirt', skin = L.skin || '#e8b896';
    // cou
    ctx.fillStyle = lin(ctx, 0, 62, 0, 82, [[0, dark(skin, 0.28)], [0.4, dark(skin, 0.1)], [1, skin]]);
    P(ctx, [40.5, 60, 59.5, 60, 61.5, 82, 38.5, 82]); ctx.fill();
    // épaules
    ctx.beginPath();
    ctx.moveTo(2, 101); ctx.bezierCurveTo(3, 88, 10, 82, 24, 79.5); ctx.bezierCurveTo(32, 78, 38, 76.5, 41, 75.5);
    ctx.quadraticCurveTo(50, 80, 59, 75.5); ctx.bezierCurveTo(62, 76.5, 68, 78, 76, 79.5); ctx.bezierCurveTo(90, 82, 97, 88, 98, 101); ctx.closePath();
    ctx.fillStyle = lin(ctx, 10, 76, 90, 100, [[0, lit(main, 0.14)], [0.5, main], [1, dark(main, 0.25)]]); ctx.fill();
    // plis et ombres sous les bras
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.moveTo(16, 101); ctx.quadraticCurveTo(18, 92, 22, 86); ctx.quadraticCurveTo(20, 94, 21, 101); ctx.fill();
    ctx.beginPath(); ctx.moveTo(84, 101); ctx.quadraticCurveTo(82, 92, 78, 86); ctx.quadraticCurveTo(80, 94, 79, 101); ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, 90); ctx.quadraticCurveTo(36, 94, 34, 101); stroke(ctx, 'rgba(0,0,0,0.08)', 0.8);
    ctx.beginPath(); ctx.moveTo(70, 90); ctx.quadraticCurveTo(64, 94, 66, 101); stroke(ctx, 'rgba(0,0,0,0.08)', 0.8);

    if (top === 'hoodie') {
      // capuche posée autour du cou
      ctx.beginPath(); ctx.moveTo(30, 80); ctx.bezierCurveTo(32, 72, 40, 72, 42, 75); ctx.quadraticCurveTo(50, 84, 58, 75);
      ctx.bezierCurveTo(60, 72, 68, 72, 70, 80); ctx.bezierCurveTo(62, 86, 38, 86, 30, 80); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 72, 0, 86, [[0, lit(main, 0.1)], [1, dark(main, 0.28)]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(41.5, 76); ctx.quadraticCurveTo(50, 85, 58.5, 76); stroke(ctx, dark(main, 0.4), 0.8);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(50 + s * 4, 82); ctx.quadraticCurveTo(50 + s * 4.6, 90, 50 + s * 4, 96); stroke(ctx, trim, 0.9);
        ctx.fillStyle = dark(trim, 0.2); ctx.fillRect(50 + s * 4 - 0.7, 95.5, 1.4, 2.6);
      });
    } else if (top === 'jacket' || top === 'cardigan') {
      var inner = o.inner || '#f4f1ea';
      P(ctx, [41, 75.5, 59, 75.5, 54, 101, 46, 101]); ctx.fillStyle = lin(ctx, 0, 75, 0, 100, [[0, dark(inner, 0.12)], [1, inner]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(42, 76); ctx.quadraticCurveTo(50, 81, 58, 76); stroke(ctx, dark(inner, 0.25), 0.7);
      if (top === 'jacket') {
        [-1, 1].forEach(function (s) {
          P(ctx, [50 + s * 9, 75, 50 + s * 2.5, 92, 50 + s * 4, 101, 50 + s * 14, 101, 50 + s * 13, 82]);
          ctx.fillStyle = lin(ctx, 50, 75, 50 + s * 14, 100, [[0, lit(main, 0.12)], [1, dark(main, 0.15)]]); ctx.fill();
          ctx.beginPath(); ctx.moveTo(50 + s * 9, 75); ctx.lineTo(50 + s * 2.5, 92); ctx.lineTo(50 + s * 4, 101); stroke(ctx, dark(main, 0.45), 0.7);
        });
      } else {
        [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(50 + s * 9, 76); ctx.lineTo(50 + s * 3, 101); stroke(ctx, dark(main, 0.3), 1); });
        [88, 95].forEach(function (y) { ell(ctx, 53.6, y, 0.9, 0.9); ctx.fillStyle = trim; ctx.fill(); });
      }
    } else if (top === 'tracksuit') {
      ctx.beginPath(); ctx.moveTo(40.5, 72); ctx.quadraticCurveTo(50, 76, 59.5, 72); ctx.lineTo(60, 77.5); ctx.quadraticCurveTo(50, 82, 40, 77.5); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 72, 0, 82, [[0, lit(main, 0.1)], [1, dark(main, 0.2)]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(50, 79); ctx.lineTo(50, 101); stroke(ctx, dark(main, 0.45), 0.8);
      ctx.fillStyle = '#c9ccd2'; ctx.fillRect(49.2, 79, 1.6, 3);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(50 + s * 24, 79.5); ctx.bezierCurveTo(50 + s * 38, 82, 50 + s * 44, 88, 50 + s * 45, 101); stroke(ctx, trim, 1.6);
        ctx.beginPath(); ctx.moveTo(50 + s * 26, 82); ctx.bezierCurveTo(50 + s * 37, 85, 50 + s * 41, 91, 50 + s * 42, 101); stroke(ctx, trim, 1.1);
      });
    } else if (top === 'sweater') {
      ctx.beginPath(); ctx.moveTo(40.5, 75.5); ctx.quadraticCurveTo(50, 82.5, 59.5, 75.5); ctx.lineTo(61, 78); ctx.quadraticCurveTo(50, 86, 39, 78); ctx.closePath();
      ctx.fillStyle = dark(main, 0.15); ctx.fill();
      for (var i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(40 + i * 2.5, 77.5 + Math.abs(i - 4) * -0.4); ctx.lineTo(40.5 + i * 2.5, 80.5 + (4 - Math.abs(i - 4)) * 0.9); stroke(ctx, rgba(dark(main, 0.4), 0.4), 0.5); }
      for (var j = 0; j < 7; j++) { ctx.beginPath(); ctx.moveTo(24 + j * 8.5, 88); ctx.lineTo(25 + j * 8.5, 101); stroke(ctx, rgba(dark(main, 0.3), 0.12), 2); }
    } else {
      // t-shirt : col rond et petit logo
      ctx.beginPath(); ctx.moveTo(40.5, 75.5); ctx.quadraticCurveTo(50, 82, 59.5, 75.5); stroke(ctx, dark(main, 0.25), 1.6);
      if (o.logo !== false) { ell(ctx, 61, 90, 3.6, 2.4); ctx.fillStyle = rgba(trim, 0.85); ctx.fill(); }
    }
    if (o.bag) [-1, 1].forEach(function (s) {
      ctx.beginPath(); ctx.moveTo(50 + s * 22, 79); ctx.bezierCurveTo(50 + s * 22, 88, 50 + s * 21, 95, 50 + s * 20, 101);
      ctx.lineTo(50 + s * 26, 101); ctx.bezierCurveTo(50 + s * 27, 95, 50 + s * 28, 88, 50 + s * 28.5, 79.6); ctx.closePath();
      ctx.fillStyle = lin(ctx, 50 + s * 20, 0, 50 + s * 28, 0, [[0, dark(o.bag, 0.1)], [1, dark(o.bag, 0.3)]]); ctx.fill();
      ctx.fillStyle = '#8d9096'; ctx.fillRect(50 + s * 24 - 2.2, 93, 4.4, 1.2);
    });
  }

  /* ---------- Accessoires ---------- */
  var ACCP = {
    glasses: function (ctx, o) {
      var col = o.glasses || '#2b2230';
      [41, 59].forEach(function (x) {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 6.6, 45.4, 13.2, 8.6, 3.4) : ctx.rect(x - 6.6, 45.4, 13.2, 8.6);
        ctx.fillStyle = 'rgba(200,225,240,0.12)'; ctx.fill(); stroke(ctx, col, 1.1);
        ctx.beginPath(); ctx.moveTo(x - 4, 47.5); ctx.lineTo(x - 1.5, 46.5); stroke(ctx, 'rgba(255,255,255,0.5)', 0.6);
      });
      ctx.beginPath(); ctx.moveTo(47.6, 48.5); ctx.quadraticCurveTo(50, 47.2, 52.4, 48.5); stroke(ctx, col, 1);
      ctx.beginPath(); ctx.moveTo(34.4, 48); ctx.lineTo(30.5, 47.4); ctx.moveTo(65.6, 48); ctx.lineTo(69.5, 47.4); stroke(ctx, col, 1);
    },
    cap: function (ctx, o) {
      var col = o.cap || '#e2574c', c2 = o.cap2 || col;
      ctx.beginPath(); ctx.moveTo(27, 37); ctx.bezierCurveTo(26, 18, 38, 11, 50, 11); ctx.bezierCurveTo(62, 11, 74, 18, 73, 37); ctx.quadraticCurveTo(50, 31, 27, 37); ctx.closePath();
      ctx.fillStyle = lin(ctx, 30, 10, 70, 38, [[0, lit(col, 0.2)], [0.5, col], [1, dark(col, 0.3)]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(50, 11); ctx.quadraticCurveTo(48, 22, 50, 33); stroke(ctx, rgba(dark(col, 0.5), 0.5), 0.6);
      ell(ctx, 50, 11.5, 1.6, 1); ctx.fillStyle = dark(col, 0.3); ctx.fill();
      // visière
      ctx.beginPath(); ctx.moveTo(28, 36.5); ctx.quadraticCurveTo(50, 30, 72, 36.5); ctx.quadraticCurveTo(70, 42.5, 50, 42); ctx.quadraticCurveTo(30, 42.5, 28, 36.5); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 33, 0, 42, [[0, lit(c2, 0.1)], [1, dark(c2, 0.2)]]); ctx.fill();
      ctx.fillStyle = 'rgba(30,20,20,0.18)'; ctx.fillRect(31, 42, 38, 2.5);
    },
    beanie: function (ctx, o) {
      var col = o.beanie || '#f2b84b', c2 = o.beanie2 || '#ffffff';
      ctx.beginPath(); ctx.moveTo(28, 37); ctx.bezierCurveTo(27, 18, 38, 12, 50, 12); ctx.bezierCurveTo(62, 12, 73, 18, 72, 37); ctx.closePath();
      ctx.fillStyle = lin(ctx, 30, 12, 70, 38, [[0, lit(col, 0.2)], [1, dark(col, 0.25)]]); ctx.fill();
      for (var i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(31 + i * 3.4, 34); ctx.quadraticCurveTo(32 + i * 3.1, 22, 50 + (i - 5.5) * 1.2, 13); stroke(ctx, rgba(dark(col, 0.3), 0.25), 0.7); }
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(27, 31.5, 46, 8, 3) : ctx.rect(27, 31.5, 46, 8);
      ctx.fillStyle = lin(ctx, 0, 31, 0, 40, [[0, lit(c2, 0.1)], [1, dark(c2, 0.18)]]); ctx.fill();
      ell(ctx, 50, 10, 4.5, 4); ctx.fillStyle = rad(ctx, 48.5, 8.5, 0.5, 5, [[0, lit(c2, 0.2)], [1, dark(c2, 0.2)]]); ctx.fill();
    },
    headphones: function (ctx, o) {
      var col = o.phones || '#3a3f55', c2 = o.phones2 || '#7fd1c7';
      ctx.beginPath(); ctx.moveTo(29, 46); ctx.bezierCurveTo(27, 18, 73, 18, 71, 46); stroke(ctx, col, 3);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(50 + s * 21.5 - 4, 42, 8, 13, 3.5) : ctx.rect(50 + s * 21.5 - 4, 42, 8, 13);
        ctx.fillStyle = lin(ctx, 50 + s * 18, 42, 50 + s * 26, 55, [[0, lit(col, 0.2)], [1, dark(col, 0.3)]]); ctx.fill();
        ctx.fillStyle = c2; ctx.fillRect(50 + s * 21.5 - (s < 0 ? 4 : -2.4) - 0.8, 44, 1.6, 9);
      });
    },
    headband: function (ctx, o) {
      ctx.beginPath(); ctx.moveTo(30, 38); ctx.bezierCurveTo(31, 22, 69, 22, 70, 38); stroke(ctx, dark(o.band || '#ff6b6b', 0.15), 4);
      ctx.beginPath(); ctx.moveTo(31, 37); ctx.bezierCurveTo(32, 23, 68, 23, 69, 37); stroke(ctx, lit(o.band || '#ff6b6b', 0.2), 1.2);
    },
    clip: function (ctx, o) {
      ctx.save(); ctx.translate(36, 30); ctx.rotate(-0.4);
      ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 1.6 : 3.8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = o.clip || '#ffd166'; ctx.fill(); stroke(ctx, dark(o.clip || '#ffd166', 0.3), 0.5); ctx.restore();
    },
    lanyard: function (ctx, o) {
      var col = o.lanyard || '#3d7cc9';
      ctx.beginPath(); ctx.moveTo(42, 77); ctx.quadraticCurveTo(44, 88, 50, 94); ctx.quadraticCurveTo(56, 88, 58, 77); stroke(ctx, col, 1.6);
      ctx.fillStyle = '#f4f4f2'; ctx.fillRect(46.5, 93, 7, 8);
      ctx.fillStyle = rgba(col, 0.7); ctx.fillRect(46.5, 93, 7, 2);
    },
    whistle: function (ctx, o) {
      ctx.beginPath(); ctx.moveTo(42, 77); ctx.quadraticCurveTo(44, 88, 50, 93); ctx.quadraticCurveTo(56, 88, 58, 77); stroke(ctx, '#e2574c', 1.1);
      ell(ctx, 50, 95, 3.2, 2.2); ctx.fillStyle = lin(ctx, 47, 93, 53, 97, [[0, '#f0f0f0'], [1, '#9aa0a8']]); ctx.fill();
    }
  };

  /* ---------- Portrait complet ---------- */
  function drawBust(ctx, ch, opt) {
    var L = ch.look || {}, o = ch.outfit || {}, skin = L.skin || '#e8b896';
    var mood = MOODS[opt.mood] || MOODS.neutral;
    var acc = C.arr ? C.arr(o.acc || []) : (o.acc || []);
    var hasHat = acc.indexOf('cap') >= 0 || acc.indexOf('beanie') >= 0;
    ctx.save(); ctx.translate(50, 76); ctx.scale(0.92, 0.92); ctx.translate(-50, -76); hairBack(ctx, L); ctx.restore();
    body(ctx, o, L);
    ctx.save(); ctx.translate(50, 76); ctx.scale(0.92, 0.92); ctx.translate(-50, -76);
    // ombre du menton sur le cou
    ell(ctx, 50, 69, 10, 4); ctx.fillStyle = rgba(dark(skin, 0.5), 0.25); ctx.fill();
    // oreilles
    [-1, 1].forEach(function (s) {
      ell(ctx, 50 + s * 19.8, 49, 3.4, 5.6, s * 0.15); ctx.fillStyle = lin(ctx, 50 + s * 17, 44, 50 + s * 23, 54, [[0, skin], [1, dark(skin, 0.2)]]); ctx.fill();
      ell(ctx, 50 + s * 20.2, 49, 1.6, 3.4, s * 0.15); ctx.fillStyle = rgba(dark(skin, 0.5), 0.22); ctx.fill();
    });
    // visage
    facePath(ctx);
    ctx.fillStyle = skin; ctx.fill();
    ctx.save(); facePath(ctx); ctx.clip();
    ctx.fillStyle = rad(ctx, 43, 40, 2, 30, [[0, rgba(lit(skin, 0.3), 0.6)], [1, rgba(skin, 0)]]); ctx.fillRect(25, 15, 50, 60);
    ctx.fillStyle = lin(ctx, 56, 0, 72, 0, [[0, rgba(dark(skin, 0.3), 0)], [1, rgba(dark(skin, 0.3), 0.45)]]); ctx.fillRect(50, 15, 25, 60);
    ctx.fillStyle = lin(ctx, 0, 58, 0, 72, [[0, rgba(dark(skin, 0.3), 0)], [1, rgba(dark(skin, 0.3), 0.3)]]); ctx.fillRect(25, 55, 50, 20);
    // ombre des cheveux sur le front
    ctx.fillStyle = lin(ctx, 0, 26, 0, 40, [[0, rgba(dark(skin, 0.5), 0.35)], [1, rgba(dark(skin, 0.5), 0)]]); ctx.fillRect(25, 20, 50, 22);
    // joues
    var blush = 0.12 + (mood.blush ? 0.2 : 0) + (mood.cheek ? 0.06 : 0);
    [-1, 1].forEach(function (s) { ctx.fillStyle = rad(ctx, 50 + s * 11, 57 - (mood.cheek || 0), 0, 7, [[0, 'rgba(225,95,100,' + blush + ')'], [1, 'rgba(225,95,100,0)']]); ctx.fillRect(30, 45, 40, 22); });
    if (L.freckles) for (var i = 0; i < 18; i++) { ell(ctx, 50 + (i % 2 ? 1 : -1) * (6 + rnd(i, 7) * 9), 52 + rnd(i, 8) * 7, 0.5, 0.45); ctx.fillStyle = rgba(dark(skin, 0.35), 0.45); ctx.fill(); }
    // barbe
    var bc = (L.hair && L.hair.color) || '#3b2a20';
    if (L.beard === 'stubble' || L.beard === 'beard') {
      ctx.beginPath(); ctx.moveTo(31, 52); ctx.bezierCurveTo(33, 64, 42, 72, 50, 72); ctx.bezierCurveTo(58, 72, 67, 64, 69, 52);
      ctx.bezierCurveTo(64, 62, 58, 60, 50, 60); ctx.bezierCurveTo(42, 60, 36, 62, 31, 52); ctx.closePath();
      if (L.beard === 'beard') { ctx.fillStyle = rgba(bc, 0.92); ctx.fill(); }
      else { ctx.save(); ctx.clip(); for (var k = 0; k < 320; k++) { ell(ctx, 30 + rnd(k, 11) * 40, 52 + rnd(k, 12) * 20, 0.3, 0.3); ctx.fillStyle = rgba(bc, 0.35); ctx.fill(); } ctx.restore(); }
    }
    if (L.beard === 'beard' || L.beard === 'moustache') {
      ctx.beginPath(); ctx.moveTo(43, 62.6); ctx.quadraticCurveTo(50, 58.6, 57, 62.6); ctx.quadraticCurveTo(50, 61.4, 43, 62.6); ctx.fillStyle = bc; ctx.fill();
    }
    ctx.restore();
    // traits du visage
    var blink = !!opt.blink, gaze = mood.gaze || null;
    eye(ctx, 41, 49.5, -1, mood, L, blink, gaze);
    eye(ctx, 59, 49.5, 1, mood, L, blink, gaze);
    var browCol = dark(bc, 0.15);
    brow(ctx, 41, 42.5, -1, mood, browCol);
    brow(ctx, 59, 42.5, 1, mood, browCol);
    nose(ctx, skin);
    mouth(ctx, mood.mouth, skin, opt.talk);
    // cheveux devant
    if (!hasHat || (L.hair && (L.hair.style === 'long' || L.hair.style === 'bob' || L.hair.style === 'braids'))) {
      if (hasHat) { ctx.save(); ctx.beginPath(); ctx.rect(0, 36, 100, 70); ctx.clip(); hairFront(ctx, L); ctx.restore(); }
      else hairFront(ctx, L);
    } else if (L.hair && L.hair.style !== 'bald') {
      // sous un bonnet ou une casquette : seulement les côtés
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(50 + s * 21, 36); ctx.quadraticCurveTo(50 + s * 21.5, 42, 50 + s * 19.8, 46); ctx.lineTo(50 + s * 18, 37); ctx.closePath(); ctx.fillStyle = L.hair.color; ctx.fill(); });
    }
    acc.forEach(function (a) { if (ACCP[a] && a !== 'lanyard' && a !== 'whistle') ACCP[a](ctx, o); });
    ctx.restore();
    acc.forEach(function (a) { if (a === 'lanyard' || a === 'whistle') ACCP[a](ctx, o); });
  }

  /* ---------- Styles de rendu ----------
     peint  : peinture numérique douce, grain léger
     cinema : lumière de côté contrastée, fond sombre, lumière de contour
     bd     : bande dessinée réaliste, encrage et ombres en aplats */
  var grainTile = null;
  function grain(ctx, w, h, a) {
    if (!grainTile) {
      grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 96;
      var g = grainTile.getContext('2d'), d = g.createImageData(96, 96);
      for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0);
    }
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(grainTile, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  function posterize(cv, levels) {
    var g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, st = 255 / (levels - 1);
    for (var i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      // garde la teinte, mais réduit la lumière à quelques paliers (aplats de BD)
      var l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) || 1, q = Math.round(l / st) * st, k = Math.max(0.35, q / l);
      p[i] = Math.min(255, p[i] * k); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k);
      p[i + 3] = p[i + 3] > 120 ? 255 : 0;
    }
    g.putImageData(d, 0, 0);
  }
  function outline(src, col, r) {
    // contour d'encre autour de la silhouette
    var o = document.createElement('canvas'); o.width = src.width; o.height = src.height;
    var g = o.getContext('2d');
    for (var a = 0; a < 16; a++) g.drawImage(src, Math.cos(a / 16 * Math.PI * 2) * r, Math.sin(a / 16 * Math.PI * 2) * r);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height);
    return o;
  }

  C.Sprites.portrait = function (canvas, ch, opt) {
    opt = opt || {};
    var style = opt.style || C.CHAR_STYLE || 'peint';
    // résolution doublée : nettes même sur les écrans haute définition
    if (!canvas._hd) { canvas._hd = true; var k = Math.min(2, 300 / Math.max(canvas.width, canvas.height)); if (k > 1) { canvas.width = Math.round(canvas.width * k); canvas.height = Math.round(canvas.height * k); } }
    var ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var c = ch.colors || {};
    if (opt.bg !== false) {
      if (style === 'cinema') {
        ctx.fillStyle = lin(ctx, 0, 0, w, h, [[0, mix(c.bg2 || '#e9b97a', '#20222c', 0.55)], [1, '#14151c']]);
      } else if (style === 'bd') {
        ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, mix(c.bg || '#fbe7c6', '#f3ead6', 0.5)], [1, mix(c.bg2 || '#e9b97a', '#f3ead6', 0.3)]]);
      } else ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, mix(c.bg || '#fbe7c6', '#8a8d96', 0.25)], [1, mix(c.bg2 || '#e9b97a', '#5a5d68', 0.35)]]);
      ctx.fillRect(0, 0, w, h);
      if (style !== 'cinema') { ctx.fillStyle = rad(ctx, w * 0.35, h * 0.3, 0, w * 0.8, [[0, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, w, h); }
    }
    // le personnage est dessiné à part, puis éclairé selon le style
    var fig = document.createElement('canvas'); fig.width = w; fig.height = h;
    var f = fig.getContext('2d');
    var s = Math.min(w, h) / 100;
    f.translate((w - 100 * s) / 2, (h - 100 * s) / 2 + 2 * s);
    f.scale(s, s);
    f.translate(50, 56); f.scale(1.1, 1.1); f.translate(-50, -54);
    drawBust(f, ch, { mood: opt.mood || 'neutral', blink: false, talk: opt.talk });
    f.setTransform(1, 0, 0, 1, 0, 0);
    if (style === 'cinema') {
      f.globalCompositeOperation = 'source-atop';
      f.fillStyle = lin(f, w * 0.2, 0, w * 0.85, 0, [[0, 'rgba(255,236,210,0.10)'], [0.45, 'rgba(20,18,30,0)'], [1, 'rgba(15,14,28,0.62)']]);
      f.fillRect(0, 0, w, h);
      f.fillStyle = lin(f, 0, 0, 0, h, [[0.6, 'rgba(10,10,20,0)'], [1, 'rgba(10,10,20,0.5)']]); f.fillRect(0, 0, w, h);
      // lumière de contour, à droite
      var rim = document.createElement('canvas'); rim.width = w; rim.height = h;
      var rg = rim.getContext('2d'); rg.drawImage(fig, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = 'rgba(160,200,255,0.55)'; rg.fillRect(0, 0, w, h);
      rg.globalCompositeOperation = 'destination-out'; rg.drawImage(fig, -w * 0.012, 0);
      f.globalCompositeOperation = 'source-over'; f.drawImage(rim, 0, 0);
      ctx.drawImage(fig, 0, 0); grain(ctx, w, h, 0.10);
    } else if (style === 'bd') {
      posterize(fig, 7);
      ctx.drawImage(outline(fig, '#1c1418', Math.max(1, w / 110)), 0, 0);
      ctx.drawImage(fig, 0, 0);
      // traits intérieurs à l'encre
      ctx.save(); ctx.translate((w - 100 * s) / 2, (h - 100 * s) / 2 + 2 * s); ctx.scale(s, s); ctx.translate(50, 56); ctx.scale(1.1, 1.1); ctx.translate(-50, -54);
      ctx.translate(50, 76); ctx.scale(0.92, 0.92); ctx.translate(-50, -76);
      facePath(ctx); stroke(ctx, 'rgba(28,20,24,0.85)', 0.9);
      ctx.beginPath(); ctx.moveTo(52.2, 47); ctx.bezierCurveTo(53.8, 51, 54.6, 54.5, 53.6, 57); stroke(ctx, 'rgba(28,20,24,0.6)', 0.6);
      ctx.restore();
      grain(ctx, w, h, 0.05);
    } else {
      // peint : ombre douce sous le personnage, couleurs un peu adoucies, grain fin
      f.globalCompositeOperation = 'source-atop';
      f.fillStyle = lin(f, w * 0.3, 0, w, 0, [[0, 'rgba(255,240,220,0.06)'], [1, 'rgba(30,25,45,0.22)']]); f.fillRect(0, 0, w, h);
      ctx.save(); ctx.filter = 'blur(' + Math.max(0.3, w / 400).toFixed(2) + 'px)'; ctx.drawImage(fig, 0, 0); ctx.restore();
      ctx.globalAlpha = 0.55; ctx.drawImage(fig, 0, 0); ctx.globalAlpha = 1;
      grain(ctx, w, h, 0.07);
    }
    if (opt.unknown) {
      ctx.fillStyle = 'rgba(30,30,50,0.62)'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(w * 0.4) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', w / 2, h / 2);
    }
  };
  C.Sprites.moodsPortrait = MOODS;
})(window.CDC);
