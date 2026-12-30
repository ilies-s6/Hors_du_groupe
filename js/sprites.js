/* Dessin des personnages en vectoriel (aucune image nécessaire).
   Chaque personnage est un collégien ou un adulte décrit dans characters.js par :
   look (peau, cheveux, bas, chaussures), outfit (haut, sac, accessoires) et mood
   (expression). Pour créer un nouveau personnage, il suffit de combiner ces options. */
(function (C) {
  var OUT = '#2b2230';

  function ell(ctx, x, y, rx, ry, fill, stroke, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || OUT; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  function tri(ctx, pts, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]); ctx.lineTo(pts[2], pts[3]); ctx.lineTo(pts[4], pts[5]); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || OUT; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function rr(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || OUT; ctx.lineWidth = 1.4; ctx.stroke(); }
  }
  function line(ctx, pts, col, w) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = col || OUT; ctx.lineWidth = w || 1.4; ctx.lineCap = 'round'; ctx.stroke();
  }
  function side(d) { return d === 'left' ? -1 : d === 'right' ? 1 : 0; }
  function legs(ctx, x, y, spread, col, step, h, shoe) {
    var a = Math.sin(step) * 2.5;
    ell(ctx, x - spread, y - 1 + a * 0.4, 3.2, h || 3, shoe || col);
    ell(ctx, x + spread, y - 1 - a * 0.4, 3.2, h || 3, shoe || col);
  }

  /* ---------- Expressions ----------
     mood : neutral, happy, sad, angry, worried, smug, surprised, shy */
  function face(ctx, d, s, hx, ey, gap, er, my, o) {
    if (d === 'up') return;
    o = o || {};
    var mood = s.mood || 'neutral';
    var sd = side(d), off = sd * 2;
    var xs = sd ? [hx + sd * gap * 0.6] : [hx - gap / 2, hx + gap / 2];
    var eyeCol = o.eyeCol || '#2a1d18';
    var blink = s.blink;
    xs.forEach(function (ex, i) {
      ex += off * 0.3;
      var dirIn = sd ? -sd : (i === 0 ? 1 : -1);   // vers le centre du visage
      if (blink || mood === 'happy') {
        ctx.beginPath();
        if (mood === 'happy') ctx.arc(ex, ey + er * 0.4, er * 1.1, Math.PI * 1.1, Math.PI * 1.9);
        else { ctx.moveTo(ex - er, ey); ctx.lineTo(ex + er, ey); }
        ctx.strokeStyle = eyeCol; ctx.lineWidth = 1.4; ctx.stroke();
      } else {
        var dy = (mood === 'sad' || mood === 'shy') ? er * 0.35 : 0;
        var rr2 = mood === 'surprised' ? er * 1.25 : er;
        ell(ctx, ex, ey + dy, rr2, rr2 * 1.15, eyeCol, false);
        ell(ctx, ex + rr2 * 0.35, ey + dy - rr2 * 0.4, rr2 * 0.38, rr2 * 0.38, o.eyeCol === '#fff' ? '#2a1d18' : '#fff', false);
        if (mood === 'smug') { ctx.fillStyle = o.lid || s.colors.body || '#ccc'; ctx.fillRect(ex - rr2 - 0.5, ey - rr2 * 1.4, rr2 * 2 + 1, rr2 * 1.1); }
      }
      // sourcils
      var by = ey - er * 2.4, bl = er * 1.4;
      var tilt = 0;
      if (mood === 'angry') tilt = 1.3; else if (mood === 'sad' || mood === 'worried' || mood === 'shy') tilt = -1.2; else if (mood === 'smug') tilt = i === 0 ? 0.6 : -0.4; else if (mood === 'surprised') tilt = -0.2;
      if (tilt || o.brows) {
        var inX = ex + dirIn * bl * 0.6, outX = ex - dirIn * bl * 0.6;
        line(ctx, [outX, by - (mood === 'surprised' ? 1.2 : 0), inX, by + tilt], o.browCol || OUT, 1.3);
      }
    });
    if (my == null) return;
    var mx = hx + (o.mouthDx != null ? o.mouthDx : sd * 2.5);
    var w = o.mouthW || 2.6;
    ctx.strokeStyle = o.mouthCol || OUT; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') { ctx.arc(mx, my - 1, w, 0.15 * Math.PI, 0.85 * Math.PI); }
    else if (mood === 'smug') { ctx.moveTo(mx - w, my); ctx.quadraticCurveTo(mx + w * 0.3, my + 1.2, mx + w, my - 1.4); }
    else if (mood === 'sad') { ctx.arc(mx, my + 2, w * 0.8, 1.15 * Math.PI, 1.85 * Math.PI); }
    else if (mood === 'angry') { ctx.moveTo(mx - w, my + 0.6); ctx.lineTo(mx + w, my - 0.2); }
    else if (mood === 'worried' || mood === 'shy') { ctx.moveTo(mx - w, my); ctx.quadraticCurveTo(mx - w / 2, my - 1, mx, my); ctx.quadraticCurveTo(mx + w / 2, my + 1, mx + w, my); }
    else if (mood === 'surprised') { ctx.ellipse(mx, my, 1.3, 1.8, 0, 0, Math.PI * 2); }
    else { ctx.moveTo(mx - w * 0.7, my); ctx.quadraticCurveTo(mx, my + 0.8, mx + w * 0.7, my); }
    ctx.stroke();
    if (mood === 'shy' || mood === 'happy') {
      ell(ctx, hx - gap * 0.85, ey + er * 2, 1.8, 1.1, 'rgba(255,110,130,0.35)', false);
      if (!sd) ell(ctx, hx + gap * 0.85, ey + er * 2, 1.8, 1.1, 'rgba(255,110,130,0.35)', false);
    }
  }

  /* Accessoires sur la tête (h = { x, y, r } : centre et rayon de la tête) */
  var ACC = {
    glasses: function (ctx, d, h, o) {
      if (d === 'up') return;
      var sd = side(d), ey = h.ey, gap = h.gap;
      var xs = sd ? [h.x + sd * gap * 0.6 + sd * 0.6] : [h.x - gap / 2, h.x + gap / 2];
      ctx.strokeStyle = o.glasses || '#2b2230'; ctx.lineWidth = 1.1;
      xs.forEach(function (x) { ctx.beginPath(); ctx.arc(x, ey, h.er * 2.1, 0, Math.PI * 2); ctx.stroke(); });
      if (!sd) line(ctx, [xs[0] + h.er * 2.1, ey, xs[1] - h.er * 2.1, ey], o.glasses || '#2b2230', 1);
    },
    cap: function (ctx, d, h, o) {
      var sd = side(d), col = o.cap || '#e2574c';
      ctx.beginPath(); ctx.ellipse(h.x, h.y - h.r * 0.45, h.r * 1.02, h.r * 0.72, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.stroke();
      if (d === 'down') ell(ctx, h.x, h.y - h.r * 0.42, h.r * 0.95, 2.4, o.cap2 || col);
      else if (sd) ell(ctx, h.x + sd * h.r * 0.95, h.y - h.r * 0.42, h.r * 0.6, 1.8, o.cap2 || col);
      ell(ctx, h.x, h.y - h.r * 1.1, 1.3, 1, o.cap2 || '#fff', false);
    },
    beanie: function (ctx, d, h, o) {
      var col = o.beanie || '#f2b84b';
      ctx.beginPath(); ctx.ellipse(h.x, h.y - h.r * 0.35, h.r * 0.98, h.r * 0.85, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.stroke();
      rr(ctx, h.x - h.r, h.y - h.r * 0.5, h.r * 2, 3.4, 1.5, o.beanie2 || '#fff');
      ell(ctx, h.x, h.y - h.r * 1.25, 2.4, 2.4, o.beanie2 || '#fff');
    },
    headphones: function (ctx, d, h, o) {
      var col = o.phones || '#3a3f55', sd = side(d);
      ctx.beginPath(); ctx.arc(h.x, h.y - 1, h.r * 1.05, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
      if (!sd || d === 'up') { rr(ctx, h.x - h.r * 1.15, h.y - 3, 3.4, 6, 1.5, o.phones2 || '#7fd1c7'); rr(ctx, h.x + h.r * 1.15 - 3.4, h.y - 3, 3.4, 6, 1.5, o.phones2 || '#7fd1c7'); }
      else rr(ctx, h.x - sd * 1.5 - 2, h.y - 3, 4, 6, 1.5, o.phones2 || '#7fd1c7');
    },
    headband: function (ctx, d, h, o) {
      ctx.beginPath(); ctx.arc(h.x, h.y + 1, h.r * 0.98, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = o.band || '#ff6b6b'; ctx.lineWidth = 2.6; ctx.stroke();
    },
    clip: function (ctx, d, h, o) {
      if (d === 'up') return;
      var x = h.x + (d === 'left' ? 3 : -h.r * 0.6), y = h.y - h.r * 0.75;
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = o.clip || '#ffd166';
      ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 1.2 : 2.8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore();
    },
    lanyard: function (ctx, d, h, o) {
      if (d === 'up') return;
      var sd = side(d), x = h.x + sd * 1.5, y0 = h.y + h.r * 0.9;
      line(ctx, [x - 3, y0, x, y0 + 7, x + 3, y0], o.lanyard || '#3d7cc9', 1);
      rr(ctx, x - 2.2, y0 + 6.5, 4.4, 5, 1, '#fff');
    },
    whistle: function (ctx, d, h, o) {
      if (d === 'up') return;
      var x = h.x + side(d) * 1.5, y0 = h.y + h.r * 0.9;
      line(ctx, [x - 3, y0, x, y0 + 6, x + 3, y0], '#e2574c', 1);
      ell(ctx, x, y0 + 7, 2, 1.5, '#d8d8d8');
    }
  };

  /* ---------- Couleurs ----------
     shade('#rrggbb', 0.2) éclaircit, shade(c, -0.2) assombrit. */
  function hexRgb(c) {
    if (!c || c[0] !== '#') return [128, 128, 128];
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    var n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  var shadeCache = {};
  function shade(c, k) {
    var key = c + k;
    if (shadeCache[key]) return shadeCache[key];
    var p = hexRgb(c), t = k < 0 ? 0 : 255, a = Math.abs(k);
    var r = p.map(function (v) { return Math.round(v + (t - v) * a); });
    return (shadeCache[key] = 'rgb(' + r[0] + ',' + r[1] + ',' + r[2] + ')');
  }
  /* Remplissage avec un léger dégradé (lumière en haut à gauche) et un contour
     fin de la même teinte, plus sombre : c'est ce qui donne du volume sans
     les gros contours noirs d'un dessin animé. */
  function vol(ctx, base, x, y, w, h) {
    var g = ctx.createLinearGradient(x - w * 0.5, y - h * 0.6, x + w * 0.45, y + h * 0.6);
    g.addColorStop(0, shade(base, 0.16));
    g.addColorStop(0.55, base);
    g.addColorStop(1, shade(base, -0.2));
    return g;
  }
  function fillVol(ctx, base, x, y, w, h, outline) {
    ctx.fillStyle = vol(ctx, base, x, y, w, h); ctx.fill();
    if (outline !== false) { ctx.strokeStyle = shade(base, -0.45); ctx.lineWidth = 0.8; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function oval(ctx, x, y, rx, ry, base, outline, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2);
    fillVol(ctx, base, x, y, rx * 2, ry * 2, outline);
  }
  function box(ctx, x, y, w, h, r, base, outline) {
    ctx.beginPath();
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    fillVol(ctx, base, x + w / 2, y + h / 2, w, h, outline);
  }
  function path(ctx, pts, base, outline) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    var xs = pts.filter(function (v, i) { return !(i % 2); }), ys = pts.filter(function (v, i) { return i % 2; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    fillVol(ctx, base, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, outline);
  }
  function stroke(ctx, pts, col, w) { line(ctx, pts, col, w); }

  /* ---------- Personnages humains ----------
     look : {
       skin  : couleur de peau,
       hair  : { style, color }  style : 'short' | 'buzz' | 'curly' | 'afro' | 'long' | 'ponytail'
               | 'bun' | 'bob' | 'braids' | 'fringe' | 'bald',
       beard : false | 'beard' | 'moustache' | 'stubble',
       eyes  : couleur des yeux,
       bottom: { type: 'jeans' | 'pants' | 'joggers' | 'shorts' | 'skirt', color },
       shoes : couleur des chaussures, sole : couleur de la semelle
     }
     La tenue (outfit) reste celle décrite plus haut : top, main, trim, inner, bag, acc. */
  var SKIN = '#e8b896';
  var HEAD_Y = -35, HEAD_RX = 7.1, HEAD_RY = 7.7;

  function hairBack(ctx, d, L, hx) {
    var hs = L.hair || {}, st = hs.style || 'short', col = hs.color || '#3b2a20';
    var back = d === 'up', sd = side(d);
    if (st === 'long') box(ctx, hx - 8.2 + sd * 0.8, HEAD_Y - 6, 16.4, back ? 17 : 15.5, 6, col);
    else if (st === 'bob') box(ctx, hx - 8 + sd * 0.6, HEAD_Y - 6, 16, 11.5, 5.5, col);
    else if (st === 'braids' && !back) {
      [-1, 1].forEach(function (k) { if (sd && k === sd) return; for (var i = 0; i < 4; i++) oval(ctx, hx + k * 6.6 - sd * 1.2, HEAD_Y + 2 + i * 3, 1.9, 1.8, col); });
    } else if (st === 'ponytail' && sd) {
      ctx.save(); ctx.translate(hx - sd * 7, HEAD_Y - 3); ctx.rotate(-sd * 0.25);
      box(ctx, -2.2, 0, 4.4, 11, 2.2, col); ctx.restore();
    } else if (st === 'afro') oval(ctx, hx, HEAD_Y - 2.5, 10.2, 9.6, col);
  }

  function hairFront(ctx, d, L, hx) {
    var hs = L.hair || {}, st = hs.style || 'short', col = hs.color || '#3b2a20';
    var back = d === 'up', sd = side(d), hy = HEAD_Y, rx = HEAD_RX, ry = HEAD_RY;
    var hl = shade(col, 0.22);
    function cap(depth, extra) {
      // calotte : le haut du crâne, du front jusqu'aux tempes
      ctx.beginPath();
      ctx.ellipse(hx, hy - 0.6, rx + (extra || 0.5), ry + (extra || 0.5), 0, Math.PI * (1 - depth), Math.PI * (2 + depth));
      ctx.closePath();
      fillVol(ctx, col, hx, hy - 4, rx * 2, ry * 1.4);
    }
    if (st === 'bald') {
      // couronne de cheveux sur les côtés et l'arrière
      if (back) { ctx.beginPath(); ctx.ellipse(hx, hy + 1, rx + 0.3, ry * 0.65, 0, 0, Math.PI); fillVol(ctx, col, hx, hy + 3, rx * 2, ry); }
      else if (!sd) { oval(ctx, hx - rx + 0.9, hy - 2.2, 1.1, 2.6, col, false, 0.2); oval(ctx, hx + rx - 0.9, hy - 2.2, 1.1, 2.6, col, false, -0.2); }
      else oval(ctx, hx - sd * 3.8, hy - 1.5, 3, 3.6, col, false);
      return;
    }
    if (back) {
      ctx.beginPath(); ctx.ellipse(hx, hy - 0.4, rx + 0.6, ry + 0.6, 0, 0, Math.PI * 2);
      fillVol(ctx, col, hx, hy - 2, rx * 2, ry * 2);
      if (st === 'short' || st === 'fringe' || st === 'buzz') { ctx.fillStyle = SKINOF(L); ctx.beginPath(); ctx.ellipse(hx, hy + ry - 0.8, rx * 0.55, 1.6, 0, 0, Math.PI); ctx.fill(); }
      if (st === 'ponytail') box(ctx, hx - 2.2, hy + 1, 4.4, 11, 2.2, col);
      if (st === 'bun') oval(ctx, hx, hy - 5, 3.6, 3.2, col);
      if (st === 'curly' || st === 'afro') for (var b = 0; b < 7; b++) oval(ctx, hx - 6 + b * 2, hy - 6 + Math.abs(b - 3) * 1.4, 2, 2, col, false);
      stroke(ctx, [hx - 2.5, hy - 6.5, hx - 1.5, hy - 2], hl, 0.8);
      return;
    }
    if (st === 'buzz') {
      ctx.globalAlpha = 0.85; cap(sd ? 0.08 : 0.04, 0.2); ctx.globalAlpha = 1; return;
    }
    if (st === 'curly' || st === 'afro') {
      cap(0.08, 0.8);
      var n = st === 'afro' ? 9 : 8;
      for (var i = 0; i < n; i++) {
        var a = Math.PI * (1.05 + i * 0.9 / (n - 1));
        oval(ctx, hx + Math.cos(a) * (rx + 0.3) - sd * 0.8, hy - 1.2 + Math.sin(a) * (ry - 0.5), 2.3, 2.1, col, false);
      }
      ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(hx - 2.5, hy - 6.5, 1.1, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (sd) {
      ctx.beginPath(); ctx.ellipse(hx - sd * 0.7, hy - 1.4, rx + 0.4, ry - 0.1, 0, Math.PI, Math.PI * 2); ctx.closePath();
      fillVol(ctx, col, hx, hy - 4, rx * 2, ry * 1.4);
    } else cap(0.03);
    if (sd) {
      // profil : les cheveux couvrent l'arrière de la tête
      oval(ctx, hx - sd * 3.9, hy - 0.8, 3.9, 6, col, false);
      if (st === 'long' || st === 'bob') box(ctx, hx - sd * 3.4 - 3.5, hy - 2, 7, st === 'long' ? 13 : 8, 3, col);
      if (st === 'fringe') path(ctx, [hx - 1, hy - 7.8, hx + sd * 7.4, hy - 4.5, hx + sd * 3.5, hy - 3.8], col, false);
      if (st === 'bun') oval(ctx, hx - sd * 3.5, hy - 7.2, 3.3, 3, col);
    } else {
      // de face : frange et mèches
      if (st === 'short') {
        path(ctx, [hx - rx, hy - 2.2, hx - rx + 1, hy - 6, hx + 2, hy - 7.6, hx + rx, hy - 3, hx + rx - 0.6, hy - 1.8, hx + 3, hy - 4.6, hx - 1, hy - 3.7, hx - 4, hy - 4.4], col, false);
      } else if (st === 'fringe') {
        path(ctx, [hx - rx, hy - 1.5, hx - rx + 1, hy - 6.5, hx + rx, hy - 4.5, hx + rx - 0.2, hy - 2, hx + 1, hy - 3.6, hx - 3, hy - 2.2], col, false);
      } else if (st === 'long' || st === 'bob' || st === 'ponytail' || st === 'braids' || st === 'bun') {
        // raie au milieu, mèches de chaque côté du visage
        path(ctx, [hx - rx - 0.6, hy - 1, hx - rx + 0.4, hy - 6.6, hx - 0.3, hy - 7.4, hx - 0.6, hy - 5.2, hx - 4.2, hy - 3, hx - rx + 0.6, hy + 1], col, false);
        path(ctx, [hx + rx + 0.6, hy - 1, hx + rx - 0.4, hy - 6.6, hx + 0.3, hy - 7.4, hx + 0.6, hy - 5.2, hx + 4.2, hy - 3, hx + rx - 0.6, hy + 1], col, false);
        if (st === 'long') { box(ctx, hx - rx - 1.2, hy - 2, 3, 12, 1.5, col, false); box(ctx, hx + rx - 1.8, hy - 2, 3, 12, 1.5, col, false); }
        if (st === 'bob') { box(ctx, hx - rx - 1.2, hy - 2, 3, 7, 1.5, col, false); box(ctx, hx + rx - 1.8, hy - 2, 3, 7, 1.5, col, false); }
        if (st === 'bun') oval(ctx, hx, hy - 8.6, 3.4, 2.8, col);
        if (st === 'ponytail') oval(ctx, hx + 4.5, hy - 6.8, 1.6, 1.3, shade(col, -0.2), false);
      }
    }
    stroke(ctx, [hx - 3.5 + sd, hy - 6.2, hx - 0.5 + sd, hy - 7], hl, 0.9);
  }

  function SKINOF(L) { return (L && L.skin) || SKIN; }

  function legsHuman(ctx, d, s, L) {
    var b = L.bottom || {}, bt = b.type || 'jeans', bc = b.color || '#3d4a66';
    var shoe = L.shoes || '#f2f2f2', sole = L.sole || '#d9d9d9', skin = SKINOF(L);
    var sd = side(d), walk = Math.sin(s.step), lift = Math.abs(walk);
    var top = -20;
    var legs = sd ? [[-1, walk * 2.6], [1, -walk * 2.6]] : [[-2.6, 0], [2.6, 0]];
    legs.forEach(function (lg, i) {
      var lx = sd ? lg[0] * 0.8 + lg[1] * sd : lg[0];
      var up = sd ? 0 : (i === 0 ? Math.max(0, walk) : Math.max(0, -walk)) * 1.6;
      var y1 = -1.4 - up;
      var bare = bt === 'shorts' || bt === 'skirt';
      var mid = bt === 'shorts' ? top + 8.5 : bt === 'skirt' ? top + 8 : y1;
      if (bare) box(ctx, lx - 1.6, mid - 1, 3.2, y1 - mid + 1.2, 1.4, skin);
      if (bt !== 'skirt') box(ctx, lx - 2.2, top, 4.4, mid - top + (bare ? 0 : 0.4), 1.6, bc);
      if (bt === 'joggers' && !bare) box(ctx, lx - 2.1, y1 - 1.8, 4.2, 1.8, 0.8, shade(bc, -0.15), false);
      // chaussure
      var fx = lx + (sd ? sd * 1.2 : 0);
      oval(ctx, fx, y1 + 0.2, sd ? 3.4 : 2.6, 1.9, shoe);
      ctx.fillStyle = sole; ctx.fillRect(fx - (sd ? 3.2 : 2.4), y1 + 1.1, sd ? 6.4 : 4.8, 0.7);
    });
    if (bt === 'skirt') path(ctx, [-5.6, top - 0.6, 5.6, top - 0.6, 7.2, top + 8.6, -7.2, top + 8.6], bc);
    return lift;
  }

  function armsHuman(ctx, d, s, L, o, front) {
    var sd = side(d), walk = Math.sin(s.step), skin = SKINOF(L);
    var main = o.main || '#5b7db1';
    var short = (o.top || 'tshirt') === 'tshirt';
    var arms = sd ? [[0, walk * 2.2]] : [[-1, walk * 1.4], [1, -walk * 1.4]];
    arms.forEach(function (a) {
      var ax = sd ? -sd * 0.5 + a[1] * sd : a[0] * 7.4;
      var hy = -6 + (sd ? 0 : a[1] * 0.4), sx = sd ? -sd * 0.5 : a[0] * 6.8;
      if (!front && !sd) return;
      // manche
      ctx.beginPath();
      ctx.moveTo(sx - 1.9, -25); ctx.lineTo(sx + 1.9, -25);
      ctx.lineTo(ax + 1.8, short ? -20.5 : hy - 1); ctx.lineTo(ax - 1.8, short ? -20.5 : hy - 1); ctx.closePath();
      fillVol(ctx, main, sx, -20, 4, 10);
      if (short) { ctx.beginPath(); ctx.moveTo(ax - 1.5, -20.6); ctx.lineTo(ax + 1.5, -20.6); ctx.lineTo(ax + 1.2, hy - 0.5); ctx.lineTo(ax - 1.2, hy - 0.5); ctx.closePath(); fillVol(ctx, skin, ax, -17, 3, 7); }
      else if (o.top === 'tracksuit') stroke(ctx, [sx + (sd ? 0 : a[0]) * 1.4, -24.5, ax + (sd ? 0 : a[0]) * 1.4, hy - 1.5], o.trim || '#fff', 0.9);
      oval(ctx, ax, hy, 1.7, 1.8, skin);
    });
  }

  function torsoHuman(ctx, d, s, L, o) {
    var back = d === 'up', sd = side(d);
    var main = o.main || '#5b7db1', trim = o.trim || '#ffffff', top = o.top || 'tshirt';
    var w = sd ? 10.5 : 14.4, x0 = -w / 2 + sd * 0.3;
    // sac à dos vu de côté : dans le dos
    if (o.bag && sd) box(ctx, -sd * 6.2 - 3.2, -25.5, 6.4, 11, 2.4, o.bag);
    // buste
    ctx.beginPath();
    ctx.moveTo(x0 + 1.5, -27); ctx.quadraticCurveTo(x0 - 0.6, -26.4, x0 - 0.2, -23.5);
    ctx.lineTo(x0 + 0.6, -12.4); ctx.lineTo(x0 + w - 0.6, -12.4); ctx.lineTo(x0 + w + 0.2, -23.5);
    ctx.quadraticCurveTo(x0 + w + 0.6, -26.4, x0 + w - 1.5, -27); ctx.closePath();
    fillVol(ctx, main, 0, -20, w, 15);
    // ourlet / ceinture
    ctx.fillStyle = shade(main, -0.12); ctx.fillRect(x0 + 0.7, -14, w - 1.4, 1.6);
    if (back) {
      if (top === 'hoodie') { ctx.beginPath(); ctx.ellipse(0, -25.5, 4.8, 2.8, 0, 0, Math.PI * 2); fillVol(ctx, shade(main, -0.06), 0, -25.5, 9, 5); }
      if (top === 'tracksuit') { stroke(ctx, [x0 + 1.4, -25, x0 + 1.6, -13], trim, 1); stroke(ctx, [x0 + w - 1.4, -25, x0 + w - 1.6, -13], trim, 1); }
      if (o.bag) { box(ctx, -5.6, -26, 11.2, 12.6, 3.4, o.bag); box(ctx, -3.8, -19.8, 7.6, 4.6, 1.6, shade(o.bag, -0.12), false); stroke(ctx, [-3, -23.6, 3, -23.6], shade(o.bag, -0.35), 0.6); }
      return;
    }
    var cx = sd * 1.4;
    if (top === 'hoodie') {
      ctx.beginPath(); ctx.ellipse(cx - sd * 1.5, -26.6, sd ? 3.6 : 5, 1.8, 0, 0, Math.PI * 2); fillVol(ctx, shade(main, -0.08), cx, -26.6, 9, 3.6);
      if (!sd) { stroke(ctx, [cx - 1.6, -25.6, cx - 1.8, -21.8], trim, 0.7); stroke(ctx, [cx + 1.6, -25.6, cx + 1.8, -21.8], trim, 0.7); }
      ctx.beginPath(); ctx.moveTo(cx - 4, -19); ctx.lineTo(cx + 4, -19); ctx.lineTo(cx + 5, -14.6); ctx.lineTo(cx - 5, -14.6); ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fill();
    } else if (top === 'jacket' || top === 'cardigan' || top === 'tracksuit') {
      var inner = o.inner || (top === 'tracksuit' ? main : '#f4f1ea');
      if (top !== 'tracksuit') path(ctx, [cx - 3.2, -26.8, cx + 3.2, -26.8, cx + 1.8, -13.2, cx - 1.8, -13.2], inner, false);
      stroke(ctx, [cx, -26.4, cx, -13.2], 'rgba(0,0,0,0.3)', 0.6);
      if (top === 'jacket') { path(ctx, [cx - 3.2, -27, cx - 0.6, -22, cx - 3.8, -23.5], shade(main, 0.08), false); path(ctx, [cx + 3.2, -27, cx + 0.6, -22, cx + 3.8, -23.5], shade(main, 0.08), false); }
      if (top === 'cardigan') [-21, -18, -15].forEach(function (yy) { ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(cx + 2.4, yy, 0.55, 0, Math.PI * 2); ctx.fill(); });
      if (top === 'tracksuit') { stroke(ctx, [x0 + 1.3, -25, x0 + 1.5, -13], trim, 1); stroke(ctx, [x0 + w - 1.3, -25, x0 + w - 1.5, -13], trim, 1); }
    } else if (top === 'sweater') {
      ctx.beginPath(); ctx.ellipse(cx, -26.6, 3.2, 1.3, 0, 0, Math.PI * 2); ctx.fillStyle = shade(main, -0.15); ctx.fill();
      for (var r = 0; r < 5; r++) stroke(ctx, [x0 + 2 + r * (w - 4) / 4, -14, x0 + 2 + r * (w - 4) / 4, -12.6], shade(main, -0.25), 0.5);
    } else {
      ctx.beginPath(); ctx.ellipse(cx, -26.8, 2.6, 1.1, 0, 0, Math.PI); ctx.fillStyle = shade(main, -0.2); ctx.fill();
      if (o.logo !== false && !sd) { ctx.fillStyle = trim; ctx.globalAlpha = 0.85; box(ctx, cx - 2, -22.5, 4, 2.4, 0.8, trim, false); ctx.globalAlpha = 1; }
    }
    if (o.bag && !sd) { stroke(ctx, [x0 + 3, -26.8, x0 + 2.6, -17], shade(o.bag, -0.1), 1.3); stroke(ctx, [x0 + w - 3, -26.8, x0 + w - 2.6, -17], shade(o.bag, -0.1), 1.3); }
  }

  function headHuman(ctx, d, s, L) {
    var back = d === 'up', sd = side(d), skin = SKINOF(L);
    var hx = sd * 1.2, hy = HEAD_Y;
    // cou
    box(ctx, hx - 2.2, -29.5, 4.4, 3.4, 1, shade(skin, -0.1), false);
    hairBack(ctx, d, L, hx);
    // oreilles
    if (!back) {
      if (!sd) { oval(ctx, hx - HEAD_RX + 0.2, hy + 0.6, 1.4, 2.1, skin); oval(ctx, hx + HEAD_RX - 0.2, hy + 0.6, 1.4, 2.1, skin); }
      else oval(ctx, hx - sd * 1.6, hy + 0.6, 1.5, 2.2, skin);
    }
    // tête
    ctx.beginPath();
    if (sd) {
      ctx.ellipse(hx, hy, HEAD_RX - 0.4, HEAD_RY, 0, 0, Math.PI * 2);
    } else ctx.ellipse(hx, hy, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
    fillVol(ctx, skin, hx, hy, HEAD_RX * 2, HEAD_RY * 2);
    if (sd) {
      // nez et menton de profil
      path(ctx, [hx + sd * (HEAD_RX - 1), hy - 1, hx + sd * (HEAD_RX + 1.3), hy + 1.8, hx + sd * (HEAD_RX - 0.8), hy + 2.4], skin, false);
    }
    var h = { x: hx, y: hy - 1, r: HEAD_RX + 0.4, ey: hy - 0.2, er: 1.05, gap: 5.2 };
    if (!back) {
      // ombre douce sous la frange + joues
      ctx.fillStyle = 'rgba(120,60,40,0.10)';
      ctx.beginPath(); ctx.ellipse(hx + sd * 1, hy - 3.2, HEAD_RX - 1.4, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(230,110,110,0.16)';
      if (!sd) { ctx.beginPath(); ctx.ellipse(hx - 3.6, hy + 2.6, 1.6, 1, 0, 0, Math.PI * 2); ctx.ellipse(hx + 3.6, hy + 2.6, 1.6, 1, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(hx + sd * 3.2, hy + 2.6, 1.6, 1, 0, 0, Math.PI * 2); ctx.fill(); }
      // nez de face
      if (!sd) stroke(ctx, [hx + 0.3, hy + 0.6, hx + 0.9, hy + 2.4, hx - 0.2, hy + 2.6], shade(skin, -0.28), 0.7);
      // barbe / moustache
      var bc = (L.hair && L.hair.color) || '#3b2a20';
      if (L.beard === 'beard') { ctx.beginPath(); ctx.ellipse(hx + sd * 1.5, hy + 4.6, sd ? 4.4 : 5.6, 3.4, 0, 0, Math.PI); ctx.fillStyle = shade(bc, 0.05); ctx.fill(); }
      if (L.beard === 'stubble') { ctx.beginPath(); ctx.ellipse(hx + sd * 1.5, hy + 4.4, sd ? 4.4 : 5.4, 3.2, 0, 0, Math.PI); ctx.fillStyle = 'rgba(60,50,45,0.18)'; ctx.fill(); }
      if (L.beard === 'beard' || L.beard === 'moustache') { ctx.beginPath(); ctx.ellipse(hx + sd * 2.6, hy + 3.4, sd ? 2 : 2.8, 0.9, 0, 0, Math.PI * 2); ctx.fillStyle = bc; ctx.fill(); }
      face(ctx, d, s, hx, h.ey, h.gap, h.er, hy + 4.6, {
        eyeCol: L.eyes || '#2a1d18', browCol: shade((L.hair && L.hair.color) || '#3b2a20', -0.1), brows: true,
        mouthCol: shade(skin, -0.55), mouthW: 1.9, mouthDx: sd * 2.8, lid: skin
      });
    }
    hairFront(ctx, d, L, hx);
    return h;
  }

  /* Proportions : jambes un peu allongées, tête un peu réduite, pour des
     silhouettes de collégiens plutôt que de « grosses têtes ». */
  var LEG_K = 1, BODY_UP = 7.6, HEAD_K = 0.64;
  function drawFigure(ctx, ch, d, s) {
    var L = ch.look || {}, o = s.outfit || {};
    ctx.save(); ctx.scale(1, LEG_K); legsHuman(ctx, d, s, L); ctx.restore();
    ctx.save(); ctx.translate(0, -BODY_UP); ctx.scale(0.95, 1);
    if (d === 'up') armsHuman(ctx, d, s, L, o, true);
    torsoHuman(ctx, d, s, L, o);
    if (d !== 'up') armsHuman(ctx, d, s, L, o, true);
    ctx.restore();
    ctx.save(); ctx.translate(0, -BODY_UP - 28); ctx.scale(HEAD_K, HEAD_K); ctx.translate(0, 28);
    var h = headHuman(ctx, d, s, L);
    if (o.acc) C.arr(o.acc).forEach(function (a) { if (ACC[a]) ACC[a](ctx, d, h, o); });
    ctx.restore();
    return h;
  }

  function state(ch, o) {
    var t = o.t || 0;
    var phase = (ch.id ? ch.id.length * 1.7 : 0) + (o.seed || 0);
    var blink = o.blink != null ? o.blink : ((t + phase) % 4.2) < 0.13;
    return {
      colors: ch.colors || {}, t: t, step: o.moving ? t * 12 : 0, outfit: ch.outfit,
      accessory: o.accessory, happy: o.happy, mood: o.mood || (o.happy ? 'happy' : null), blink: blink, talk: o.talk
    };
  }

  /* Styles « cinéma » et « bd » : le personnage est dessiné à part, puis éclairé
     (lumière de côté et contour lumineux) ou encré (contour noir et ombre en aplat). */
  var OFF = { S: 4, W: 34, H: 64, X: 17, Y: 58 }, offCv = null, offCv2 = null;
  function drawStyled(ctx, ch, o, style) {
    var S = OFF.S, w = OFF.W * S, h = OFF.H * S;
    if (!offCv) { offCv = document.createElement('canvas'); offCv.width = w; offCv.height = h; offCv2 = document.createElement('canvas'); offCv2.width = w; offCv2.height = h; }
    var g = offCv.getContext('2d'), g2 = offCv2.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    g.setTransform(S, 0, 0, S, OFF.X * S, OFF.Y * S);
    drawFigure(g, ch, o.dir || 'down', state(ch, o));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.clearRect(0, 0, w, h);
    if (style === 'cinema') {
      g.globalCompositeOperation = 'source-atop';
      var gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, 'rgba(255,230,200,0.12)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(15,15,30,0.55)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g2.drawImage(offCv, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = 'rgba(255,240,215,0.7)'; g2.fillRect(0, 0, w, h);
      g2.globalCompositeOperation = 'destination-out'; g2.drawImage(offCv, 2.2, 1.5);
      g.globalCompositeOperation = 'source-over'; g.drawImage(offCv2, 0, 0);
    } else {
      // encre : contour autour de la silhouette, ombre en aplat sur le côté droit
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(20,15,30,0.22)'; g.fillRect(w * 0.56, 0, w, h);
      for (var a = 0; a < 12; a++) g2.drawImage(offCv, Math.cos(a / 12 * Math.PI * 2) * 2.4, Math.sin(a / 12 * Math.PI * 2) * 2.4);
      g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#1c1418'; g2.fillRect(0, 0, w, h);
      g2.globalCompositeOperation = 'source-over'; g2.drawImage(offCv, 0, 0);
      g.globalCompositeOperation = 'copy'; g.drawImage(offCv2, 0, 0); g.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(offCv, -OFF.X, -OFF.Y, OFF.W, OFF.H);
  }

  C.Sprites = {
        acc: ACC,
    /* Dessine un personnage : (x, y) = position des pattes */
    draw: function (ctx, ch, x, y, o) {
      o = o || {};
      var t = o.t || 0;
      var bob = o.moving ? Math.abs(Math.sin(t * 12)) * 2 : Math.sin(t * 2.2) * 0.6;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      // ombre au sol, allongée dans la direction opposée au soleil
      var sun = (C.Light && !o.noSun) ? C.Light.sun : { x: 0, y: 0 };
      var shx = sun.x * 4, shy = sun.y * 1.6;
      var sg = ctx.createRadialGradient(shx, shy, 0, shx, shy, 11 + Math.abs(sun.x) * 2.5);
      sg.addColorStop(0, 'rgba(20,22,32,0.34)'); sg.addColorStop(0.55, 'rgba(20,22,32,0.2)'); sg.addColorStop(1, 'rgba(20,22,32,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(shx, shy, 10 + Math.abs(sun.x) * 2.5, 3.8 + Math.abs(sun.y) * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      var sc = (ch.scale || 1) * (o.scale || 1);
      ctx.scale(sc, sc);
      ctx.translate(0, -bob);
      var style = o.style || C.CHAR_STYLE || 'peint';
      if (style === 'peint') drawFigure(ctx, ch, o.dir || 'down', state(ch, o));
      else drawStyled(ctx, ch, o, style);
      ctx.restore();
    },
    /* Portrait pour la boîte de dialogue, le carnet, le téléphone */
    portrait: function (canvas, ch, opt) {
      opt = opt || {};
      var ctx = canvas.getContext('2d');
      var w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (opt.bg !== false) {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, (ch.colors && ch.colors.bg) || '#fbe7c6');
        g.addColorStop(1, (ch.colors && ch.colors.bg2) || '#e9b97a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
      // cadrage « photo de classe » : la tête et le haut du buste
      var s = h / 34;
      ctx.save();
      ctx.translate(w / 2, h + 11.5 * s);
      ctx.scale(s, s);
      drawFigure(ctx, ch, 'down', state(ch, { t: opt.t || 0, mood: opt.mood, blink: false, talk: opt.talk }));
      ctx.restore();
      if (opt.unknown) {
        ctx.fillStyle = 'rgba(30,30,50,0.6)'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(w * 0.4) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', w / 2, h / 2);
      }
    }
  };
})(window.CDC);
