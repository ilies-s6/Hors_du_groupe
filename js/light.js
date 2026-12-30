/* Lumière et ambiance : couleur de la lumière selon le moment de la journée,
   ombres des bâtiments, rayons de soleil par les fenêtres, ombres des nuages,
   feuilles qui tombent, oiseaux, poussière dans la lumière.
   Pour régler l'ambiance d'un moment, modifie LIGHTS ci-dessous
   (« moment » vient de la ligne du temps dans episodes/ep1/config.js). */
(function (C) {
  var T = C.TILE;

  var LIGHTS = {
    //        sun : direction et longueur des ombres (en cases) · tint : couleur de la lumière (multiplication)
    //        warm : voile chaud (0 = aucun) · beams : force des rayons aux fenêtres · clouds : ombres des nuages
    matin: { sun: [-1.3, 0.9], tint: '#efe6e0', warm: 0.10, warmCol: '255,190,150', beams: 0.16, clouds: 0.10, shade: 0.24 },
    recre: { sun: [-0.7, 0.8], tint: '#faf6ee', warm: 0.05, warmCol: '255,230,190', beams: 0.12, clouds: 0.12, shade: 0.22 },
    midi:  { sun: [0.15, 0.55], tint: '#fffdf8', warm: 0.03, warmCol: '255,245,220', beams: 0.08, clouds: 0.14, shade: 0.24 },
    fin:   { sun: [1.5, 0.9], tint: '#f3dcc4', warm: 0.16, warmCol: '255,160,80', beams: 0.20, clouds: 0.08, shade: 0.26 },
    soir:  { sun: [0, 0.4], tint: '#8f97bd', warm: 0, warmCol: '120,140,255', beams: 0, clouds: 0, shade: 0.1 }
  };
  var INDOOR_TINT = '#f6f4f0';

  var cache = { key: null }, clouds = null, maskSmall = null, leaves = [], birds = [], motes = [];
  var indoorK = 0;

  function preset() {
    var m = (C.Time && C.S) ? (C.Time.cur().moment || 'recre') : 'recre';
    return LIGHTS[m] || LIGHTS.recre;
  }
  function outdoorTile(tx, ty) {
    var W = C.World, d = W.tileDef(W.tileAt(tx, ty));
    return !!C.Draw.OUTDOOR[d.ground] && d.ground !== 'hedge' && d.ground !== 'water';
  }
  function wallTile(tx, ty) { var W = C.World; return W.tileAt(tx, ty) === '#' || W.tileDef(W.tileAt(tx, ty)).ground === 'wall'; }

  /* Ombres portées des bâtiments et rayons des fenêtres : calculés une fois par moment */
  function build(L) {
    var W = C.World, k = 0.25;
    var sh = document.createElement('canvas');
    sh.width = Math.ceil(W.pw * k); sh.height = Math.ceil(W.ph * k);
    var g = sh.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#000';
    var dx = L.sun[0] * T, dy = L.sun[1] * T;
    for (var ty = 0; ty < W.h; ty++) for (var tx = 0; tx < W.w; tx++) {
      if (!wallTile(tx, ty)) continue;
      // le mur « balaie » son ombre dans la direction opposée au soleil
      for (var s = 0; s <= 8; s++) g.fillRect(tx * T + dx * s / 8, ty * T + T * 0.3 + dy * s / 8, T, T * 0.7);
    }
    // bords adoucis (pénombre)
    var sh2 = document.createElement('canvas'); sh2.width = sh.width; sh2.height = sh.height;
    var g2 = sh2.getContext('2d');
    g2.filter = 'blur(2px)'; g2.drawImage(sh, 0, 0); g2.filter = 'none';
    sh = sh2; g = g2; g.setTransform(k, 0, 0, k, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    for (ty = 0; ty < W.h; ty++) for (tx = 0; tx < W.w; tx++) if (!outdoorTile(tx, ty)) g.fillRect(tx * T - 0.5, ty * T - 0.5, T + 1, T + 1);

    // rayons de soleil sur le sol des salles (fenêtres du mur du haut)
    var bm = document.createElement('canvas');
    bm.width = sh.width; bm.height = sh.height;
    var b = bm.getContext('2d'); b.scale(k, k);
    if (L.beams > 0) for (ty = 1; ty < W.h; ty++) for (tx = 0; tx < W.w; tx++) {
      if (!wallTile(tx, ty - 1) || wallTile(tx, ty)) continue;
      var gr = W.tileDef(W.tileAt(tx, ty)).ground;
      if (!(gr === 'floor' || gr === 'carpet' || gr === 'office') || tx % 3 !== 1) continue;
      var x0 = tx * T + 6, y0 = ty * T, len = T * 2.6, sl = -L.sun[0] * T * 0.9;
      var lg = b.createLinearGradient(0, y0, 0, y0 + len);
      lg.addColorStop(0, 'rgba(255,240,200,1)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
      b.fillStyle = lg;
      b.beginPath(); b.moveTo(x0, y0); b.lineTo(x0 + 20, y0); b.lineTo(x0 + 26 + sl, y0 + len); b.lineTo(x0 - 6 + sl, y0 + len); b.closePath(); b.fill();
    }
    // masque « dehors » en très basse résolution, pour les nuages
    var mk = 1 / 8, m = document.createElement('canvas');
    m.width = Math.ceil(W.pw * mk); m.height = Math.ceil(W.ph * mk);
    var mg = m.getContext('2d'); mg.scale(mk, mk); mg.fillStyle = '#fff';
    for (ty = 0; ty < W.h; ty++) for (tx = 0; tx < W.w; tx++) if (outdoorTile(tx, ty)) mg.fillRect(tx * T, ty * T, T, T);
    clouds = document.createElement('canvas'); clouds.width = m.width; clouds.height = m.height;
    maskSmall = m;
    cache = { key: W.map, L: L, shadow: sh, beams: bm };
  }

  function drawClouds(ctx, t, L) {
    var W = C.World, c = clouds.getContext('2d'), w = clouds.width, h = clouds.height;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    for (var i = 0; i < 5; i++) {
      var r = (40 + C.Draw.hash(i, 1, 3) * 40);
      var x = ((C.Draw.hash(i, 2, 3) * (w + r * 2) + t * (1.2 + i * 0.25)) % (w + r * 2)) - r;
      var y = C.Draw.hash(i, 3, 3) * h;
      var gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, r * 1.4, r * 0.8, 0.3, 0, Math.PI * 2); c.fill();
    }
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(maskSmall, 0, 0);
    ctx.save(); ctx.globalAlpha = L.clouds; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(clouds, 0, 0, W.pw, W.ph); ctx.restore();
  }

  /* ---------- Petites animations ---------- */
  function trees() {
    return C.World.props.filter(function (p) { return p.type === 'tree' || p.type === 'bigtree'; });
  }
  function updateParticles(dt, t, L) {
    var R = C.Render, W = C.World;
    // feuilles qui tombent des arbres visibles
    var tr = trees().filter(function (p) { return R.onScreen(p.px + p.pw / 2, p.py, 120); });
    if (tr.length && leaves.length < 14 && Math.random() < dt * 1.4) {
      var p = tr[Math.floor(Math.random() * tr.length)], big = p.type === 'bigtree';
      leaves.push({ x: p.px + p.pw / 2 + (Math.random() - 0.5) * (big ? 60 : 36), y: p.py + p.ph - (big ? 70 : 42), gy: p.py + p.ph + Math.random() * 30,
        vx: (Math.random() - 0.3) * 8, life: 0, rot: Math.random() * 6, col: ['#b5a03c', '#c9843a', '#8fa83c', '#a5682f'][Math.floor(Math.random() * 4)] });
    }
    leaves.forEach(function (l) {
      l.life += dt;
      if (l.y < l.gy) { l.y += dt * 9; l.x += Math.sin(l.life * 2.4 + l.rot) * dt * 12 + l.vx * dt; l.rot += dt * 2; }
    });
    leaves = leaves.filter(function (l) { return l.life < 9; });
    // oiseaux qui traversent le ciel de temps en temps (dehors seulement)
    if (birds.length === 0 && indoorK < 0.5 && L.clouds > 0 && Math.random() < dt * 0.06) {
      var fromLeft = Math.random() < 0.5, n = 2 + Math.floor(Math.random() * 3), y0 = R.cam.y + Math.random() * R.vh * 0.6;
      for (var i = 0; i < n; i++) birds.push({ x: fromLeft ? R.cam.x - 40 - i * 14 : R.cam.x + R.vw + 40 + i * 14, y: y0 + i * 9 - (i % 2) * 14, v: (fromLeft ? 1 : -1) * (70 + Math.random() * 20), ph: Math.random() * 6 });
    }
    birds.forEach(function (b) { b.x += b.v * dt; b.y -= dt * 6; });
    birds = birds.filter(function (b) { return b.x > R.cam.x - 200 && b.x < R.cam.x + R.vw + 200; });
    // poussière dans les rayons de soleil
    if (L.beams > 0 && indoorK > 0.5 && motes.length < 24 && Math.random() < dt * 6) {
      var P = C.Player;
      motes.push({ x: P.x + (Math.random() - 0.5) * R.vw, y: P.y + (Math.random() - 0.5) * R.vh, life: 0, max: 3 + Math.random() * 3, ph: Math.random() * 6 });
    }
    motes.forEach(function (m) { m.life += dt; m.x += Math.sin(m.life + m.ph) * dt * 3; m.y -= dt * 2; });
    motes = motes.filter(function (m) { return m.life < m.max; });
  }

  var lastT = 0;
  C.Light = {
    presets: LIGHTS,
    sun: { x: -0.7, y: 0.8 },

    /* Passe « monde » : appelée après les décors et les personnages */
    world: function (ctx, t) {
      var L = preset(), W = C.World;
      if (cache.key !== W.map || cache.L !== L) build(L);
      this.sun.x = L.sun[0]; this.sun.y = L.sun[1];
      var dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      // sommes-nous dedans ou dehors ? (transition douce)
      var P = C.Player, inside = !outdoorTile(Math.floor(P.x / T), Math.floor(P.y / T));
      indoorK += ((inside ? 1 : 0) - indoorK) * Math.min(1, dt * 3);
      updateParticles(dt, t, L);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = L.shade; ctx.drawImage(cache.shadow, 0, 0, W.pw, W.ph);
      if (L.beams > 0) { ctx.globalAlpha = L.beams; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(cache.beams, 0, 0, W.pw, W.ph); }
      ctx.restore();
      if (L.clouds > 0) drawClouds(ctx, t, L);

      // feuilles
      leaves.forEach(function (l) {
        var a = Math.min(1, (9 - l.life) / 2);
        ctx.save(); ctx.globalAlpha = a; ctx.translate(l.x, l.y); ctx.rotate(l.rot);
        ctx.fillStyle = l.col; ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 1.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      // poussière
      motes.forEach(function (m) {
        var a = Math.sin(Math.PI * m.life / m.max) * 0.5;
        ctx.fillStyle = 'rgba(255,244,210,' + a.toFixed(3) + ')';
        ctx.fillRect(m.x, m.y, 0.9, 0.9);
      });
      // oiseaux : ombre au sol + silhouette
      birds.forEach(function (b) {
        var f = Math.sin(t * 14 + b.ph) * 2.2, dir = b.v > 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(20,20,30,0.15)';
        ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 46, 3, 1.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(40,36,45,0.85)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x - 4 * dir, b.y - f); ctx.quadraticCurveTo(b.x - 1.5 * dir, b.y - 1, b.x, b.y); ctx.quadraticCurveTo(b.x + 1.5 * dir, b.y - 1, b.x + 4 * dir, b.y - f); ctx.stroke();
      });
    },

    /* Passe « écran » : couleur de la lumière et vignettage */
    screen: function (ctx) {
      var L = preset(), cv = ctx.canvas, w = cv.width, h = cv.height;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = L.tint; ctx.globalAlpha = 1 - indoorK * 0.6; ctx.fillRect(0, 0, w, h);
      if (indoorK > 0.01) { ctx.globalAlpha = indoorK; ctx.fillStyle = INDOOR_TINT; ctx.fillRect(0, 0, w, h); }
      ctx.globalAlpha = 1;
      if (L.warm > 0) {
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = 'rgba(' + L.warmCol + ',' + (L.warm * (1 - indoorK * 0.5)).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalCompositeOperation = 'source-over';
      var vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, 'rgba(15,12,25,0)'); vg.addColorStop(1, 'rgba(15,12,25,0.30)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };
})(window.CDC);
