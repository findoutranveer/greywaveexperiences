/* ============================================================
   GREYWAVE EXPERIENCES — V4 motion
   No build step. three.min.js is only loaded for the city walk.
   ============================================================ */
(function () {
  "use strict";
  var WA = "918400500528";
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var waLink = function (m) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(m); };

  /* ---- The Greywave arch: one shape used by the intro, the page
     transitions, the hero window and the 3D gates.
     Origin is bottom-centre, y points up. ---- */
  var HALF = [[-.5, 0], [-.475, .19], [-.375, .35], [-.21, .47], [0, .62]];
  function traceArch(p, w, h, ox, oy, flip) {
    var y0 = h - .62 * w, s = flip ? -1 : 1;
    var X = function (x) { return ox + x; }, Y = function (y) { return oy + s * y; };
    var segs = [];
    for (var i = 0; i < 4; i++) {
      var a = HALF[i], b = HALF[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
      var c = i === 3 ? [-.09, .475] : [(a[0] + b[0]) / 2 - dy * .34, (a[1] + b[1]) / 2 + dx * .34];
      segs.push([a, c, b]);
    }
    p.moveTo(X(-w / 2), Y(0));
    p.lineTo(X(-w / 2), Y(y0));
    segs.forEach(function (g) { p.quadraticCurveTo(X(g[1][0] * w), Y(y0 + g[1][1] * w), X(g[2][0] * w), Y(y0 + g[2][1] * w)); });
    segs.slice().reverse().forEach(function (g) { p.quadraticCurveTo(X(-g[1][0] * w), Y(y0 + g[1][1] * w), X(-g[0][0] * w), Y(y0 + g[0][1] * w)); });
    p.lineTo(X(w / 2), Y(0));
    p.lineTo(X(-w / 2), Y(0));
  }

  /* A flat colour with an arch cut out of it, drawn crisp at any size */
  function Portal(cv, colour) {
    var ctx = cv.getContext("2d"), W = 0, H = 0, r = 1;
    function size() {
      r = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r;
    }
    size();
    return {
      size: size,
      w: function () { return W; }, h: function () { return H; },
      draw: function (w, h, cx, base, line) {
        ctx.setTransform(r, 0, 0, r, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = colour;
        ctx.beginPath(); ctx.rect(0, 0, W, H);
        if (w > 1) traceArch(ctx, w, h, cx, base, true);
        ctx.fill("evenodd");
        if (line && w > 1) {
          ctx.strokeStyle = "#C29A5B"; ctx.lineWidth = 1.5; ctx.globalAlpha = line;
          var k = Math.min(26, w * .07);
          ctx.beginPath(); traceArch(ctx, w + k, h + k * .75, cx, base, true); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      },
      clear: function () { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
    };
  }

  /* ---- one animation loop for everything ---- */
  var ticks = [], mouse = { x: 0, y: 0 }, soft = { x: 0, y: 0 }, last = 0;
  addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  function loop(t) {
    var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    soft.x += (mouse.x - soft.x) * Math.min(1, dt * 4);
    soft.y += (mouse.y - soft.y) * Math.min(1, dt * 4);
    for (var i = 0; i < ticks.length; i++) ticks[i](dt, t);
    requestAnimationFrame(loop);
  }

  /* ---- full-screen doorway: intro and page transitions ---- */
  var gate = $("#gate"), gatePortal = gate && Portal($("canvas", gate), "#211A13"), gateRun = 0;
  function gateTo(open, ms, done) {
    if (!gate || reduce) { if (gate) gate.hidden = true; done && done(); return; }
    var id = ++gateRun, t0 = performance.now();
    gate.hidden = false; gatePortal.size();
    var W = gatePortal.w(), H = gatePortal.h(), big = Math.max(W, H) * 3.4;
    (function step(now) {
      if (id !== gateRun) return;
      var t = clamp((now - t0) / ms, 0, 1), e = open ? t * t * t * (t * (t * 6 - 15) + 10) : 1 - Math.pow(1 - t, 3);
      var k = open ? e : 1 - e;                       /* 0 shut, 1 wide open */
      var w = k <= 0 ? 0 : 2 * Math.pow(big / 2, k), h = w * 1.5;
      gatePortal.draw(w, h, W / 2, H / 2 + h * .5, 1 - smooth(.8, 1, k));
      if (t < 1) requestAnimationFrame(step);
      else { if (open) gate.hidden = true; done && done(); }
    })(t0);
    /* never leave a visitor behind a closed door, even in a throttled tab */
    setTimeout(function () { if (open && id === gateRun) gate.hidden = true; }, ms + 900);
  }

  /* ---- headings: words tip up into place ---- */
  function split(el) {
    if (el.dataset.split) return; el.dataset.split = "1";
    var words = el.textContent.trim().split(/\s+/), full = words.join(" ");
    el.textContent = "";
    var sr = doc.createElement("span"); sr.className = "sr"; sr.textContent = full; el.appendChild(sr);
    var vis = doc.createElement("span"); vis.setAttribute("aria-hidden", "true"); el.appendChild(vis);
    words.forEach(function (w, i) {
      var s = doc.createElement("span"); s.className = "w"; s.style.setProperty("--i", i); s.textContent = w;
      vis.appendChild(s); vis.appendChild(doc.createTextNode(" "));
    });
  }

  var observers = [];
  function watch(els, fn, opt) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { fn(e, io); }); }, opt || {});
    els.forEach(function (e) { io.observe(e); }); observers.push(io); return io;
  }

  /* ---- hero: the film folds into a jharokha window as you scroll ---- */
  function hero(main) {
    var sec = $(".hero", main); if (!sec || reduce) return;
    var cv = $(".hero-portal", sec), film = $(".hero-media", sec), copy = $(".hero-copy", sec),
      shade = $(".hero-shade", sec), idea = $(".hero-idea", sec), portal = Portal(cv, "#FAF6EF");
    var words = $$(".hero-idea h2 .w", sec), cur = -1, dirty = true;
    addEventListener("resize", function () { if (cv.isConnected) { portal.size(); dirty = true; } });
    ticks.push(function (dt) {
      var r = sec.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < 0) return;
      var want = clamp(-r.top / (r.height - vh), 0, 1);
      if (cur < 0) cur = want;
      cur += (want - cur) * Math.min(1, dt * 9);
      var W = portal.w(), H = portal.h(), wide = W > 860;
      film.style.setProperty("--mx", (soft.x * -14).toFixed(2) + "px");
      film.style.setProperty("--my", (soft.y * -10).toFixed(2) + "px");
      if (Math.abs(want - cur) < .0004 && !dirty) return; dirty = false;
      var k = smooth(0, .62, cur);
      var tw = wide ? Math.min(W * .3, H * .5) : Math.min(W * .56, H * .27), th = tw * 1.5;
      var tx = wide ? W * .74 : W * .5, tb = wide ? H * .54 + th / 2 : H * .1 + th;
      var big = Math.max(W, H) * 2.6, w = big * Math.pow(tw / big, k);
      var cx = lerp(W / 2, tx, k), h = w * 1.5, base = lerp(H / 2 + big * .75, tb, Math.pow(k, .35));
      base = tb + (H / 2 + big * .75 - tb) * ((w - tw) / (big - tw));
      cx = tx + (W / 2 - tx) * ((w - tw) / (big - tw));
      if (k < .002) portal.clear(); else portal.draw(w, h, cx, base, smooth(.5, 1, k));
      var f = k < .002 ? 0 : clamp(Math.min((H - h) / (H - th), (W - w) / (W - tw)), 0, 1), s = lerp(1, wide ? .77 : .6, f);   /* the film only shrinks once the arch is shorter than the screen */
      film.style.transform = "translate3d(" + ((tx - W / 2) * f) + "px," + ((tb - th / 2 - H / 2) * f) + "px,0) scale(" + s + ")";
      shade.style.opacity = 1 - k;
      var out = smooth(0, .26, cur);
      copy.style.opacity = 1 - out;
      copy.style.transform = "perspective(900px) translate3d(0," + (-90 * out) + "px,0) rotateX(" + (18 * out) + "deg)";
      copy.style.visibility = out > .99 ? "hidden" : "";
      idea.style.visibility = cur > .3 ? "visible" : "hidden";
      words.forEach(function (el, i) { el.style.opacity = lerp(.13, 1, smooth(0, 1, (cur - .44) / .4 * (words.length + 5) / 5 - i / 5)); });
      $(".lead", idea).style.opacity = smooth(.78, .92, cur);
      $(".eyebrow", idea).style.opacity = smooth(.36, .46, cur);
    });
  }

  /* ---- 3D walk through six painted gates ---- */
  var CITIES = [
    ["jaipur", 0x9c4a3c, 0xe2a488], ["jodhpur", 0x1f4a94, 0x86aee6], ["udaipur", 0x5b3350, 0xe0a07c],
    ["jaisalmer", 0xa8691f, 0xf3c877], ["ranthambore", 0x34472c, 0xb9b472], ["pushkar", 0x7c2632, 0xe79a62]
  ];
  var threeJob;
  function loadThree() {
    return threeJob || (threeJob = new Promise(function (ok, no) {
      if (window.THREE) return ok();
      var s = doc.createElement("script"); s.src = "three.min.js"; s.onload = ok; s.onerror = no; doc.head.appendChild(s);
    }));
  }
  /* fetched as blobs so WebGL may read them wherever the page is hosted */
  function blobURL(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }); }

  function walk(main) {
    var sec = $(".walk", main); if (!sec || reduce) return;
    var probe; try { probe = doc.createElement("canvas").getContext("webgl"); } catch (e) { }
    if (!probe) return;
    var ext = probe.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext();
    sec.classList.add("is-3d");
    watch([sec], function (e, io) {
      if (!e.isIntersecting) return; io.disconnect();
      loadThree().then(function () { build(sec); }).catch(function (err) { console.warn("3D walk off:", err); sec.classList.remove("is-3d"); });
    }, { rootMargin: "150% 0px" });
  }

  function build(sec) {
    var T = window.THREE, cv = $("canvas", sec), stage = $(".walk-stage", sec), caps = $$(".walk-cap", sec), dots = $$(".walk-nav button", sec);
    var small = innerWidth <= 860, N = CITIES.length, GAP = 25, AW = 4.3, AH = 6.6;
    var rnd = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    rnd.outputEncoding = T.sRGBEncoding;
    rnd.shadowMap.enabled = true; rnd.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .1, 90);
    scene.add(new T.HemisphereLight(0xfff3e0, 0x4a3222, .42));
    var sun = new T.DirectionalLight(0xffe6c4, .8);
    sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    var sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90;
    rnd.shadowMap.autoUpdate = false;          /* nothing in the rooms moves, so shadows are drawn once per room */
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    scene.add(sun, sun.target);

    function solid(w, h, inner, depth) {       /* arch-shaped band */
      var s = new T.Shape(); traceArch(s, w, h, 0, 0);
      var o = new T.Path(); traceArch(o, w - inner * 2, h - inner * 1.5, 0, 0); s.holes.push(o);
      return new T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 2, curveSegments: 10 });
    }
    var ws = new T.Shape(); ws.moveTo(-32, -1); ws.lineTo(32, -1); ws.lineTo(32, 34); ws.lineTo(-32, 34); ws.lineTo(-32, -1);
    var hole = new T.Path(); traceArch(hole, AW, AH, 0, 0); ws.holes.push(hole);
    [-1, 1].forEach(function (d) { [4.7, 7.7, 10.7].forEach(function (x) { var n = new T.Path(); traceArch(n, 1.7, 3.3, d * x, 1.5); ws.holes.push(n); }); });
    var G = {
      wall: new T.ExtrudeGeometry(ws, { depth: .8, bevelEnabled: false, curveSegments: 12 }),
      back: new T.PlaneGeometry(64, 35),
      r1: solid(AW + .62, AH + .46, .3, .34), r2: solid(AW + 1.5, AH + 1.15, .16, .16),
      n1: solid(2.1, 3.6, .19, .2), n2: solid(1.24, 2.7, .1, .12),
      col: new T.CylinderGeometry(.13, .16, 4.3, 14), bulb: new T.SphereGeometry(.24, 18, 12), foot: new T.CylinderGeometry(.24, .3, .4, 14),
      sill: new T.BoxGeometry(26, .16, .5), cor: new T.BoxGeometry(64, .26, .62), dent: new T.BoxGeometry(.24, .34, .4),
      floor: new T.PlaneGeometry(64, GAP), step: new T.BoxGeometry(AW + 1.9, .16, 1.5), pic: new T.PlaneGeometry(AH * .78, AH * 1.04)
    };
    var blank = new T.DataTexture(new Uint8Array([42, 32, 24, 255]), 1, 1); blank.needsUpdate = true;
    var gates = CITIES.map(function (c, i) {
      var g = new T.Group(); g.position.z = -i * GAP;
      var base = new T.Color(c[1]), hi = new T.Color(c[2]);
      var mWall = new T.MeshStandardMaterial({ color: base, roughness: .92 }),
        mTrim = new T.MeshStandardMaterial({ color: base.clone().lerp(hi, .5), roughness: .75 }),
        mDeep = new T.MeshStandardMaterial({ color: base.clone().multiplyScalar(.55), roughness: 1 }),
        mGold = new T.MeshStandardMaterial({ color: 0xd9ae66, roughness: .38, metalness: .45 });
      function add(geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
      add(G.wall, mWall, 0, 0, -.8).castShadow = false;
      [-1, 1].forEach(function (d) {
        var b = add(new T.PlaneGeometry(9, 5), mDeep, d * 7.7, 3.2, -.62); b.castShadow = false;
        [4.7, 7.7, 10.7].forEach(function (x) { add(G.n1, mTrim, d * x, 1.35, 0); add(G.n2, mGold, d * x, 1.5, -.5); });
        add(G.col, mTrim, d * 3.12, 2.55, .32); add(G.foot, mTrim, d * 3.12, .2, .32); add(G.bulb, mGold, d * 3.12, 4.86, .32); add(G.foot, mTrim, d * 3.12, 5.16, .32).rotation.x = Math.PI;
      });
      add(G.r1, mTrim); add(G.r2, mGold, 0, 0, 0);
      add(G.cor, mTrim, 0, 8.2, .25); add(G.cor, mTrim, 0, 9.3, .32);
      var dn = new T.InstancedMesh(G.dent, mTrim, 60), mt = new T.Matrix4();
      for (var k = 0; k < 60; k++) { mt.makeTranslation(-14.75 + k * .5, 7.9, .2); dn.setMatrixAt(k, mt); } dn.castShadow = true; g.add(dn);
      var fl = add(G.floor, mDeep, 0, 0, GAP / 2 - .8); fl.rotation.x = -Math.PI / 2;
      add(G.step, mTrim, 0, .08, .2);
      /* still photo and film live in one shader, so swapping them never stalls a frame */
      var mPic = new T.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { a: { value: blank }, b: { value: blank }, still: { value: 0 }, film: { value: 0 }, fade: { value: 1 } },
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec2 v;uniform sampler2D a,b;uniform float still,film,fade;void main(){vec3 c=mix(vec3(.16,.12,.09),texture2D(a,v).rgb,still);gl_FragColor=vec4(mix(c,texture2D(b,v).rgb,film),fade);}"
      });
      var p = new T.Mesh(G.pic, mPic); p.position.set(0, AH / 2, -.86); p.renderOrder = 2; g.add(p);
      scene.add(g);
      return { g: g, pic: p, mat: mPic, name: c[0], z: g.position.z, state: 0, u: mPic.uniforms };
    });

    /* drifting dust in the light */
    var DN = small ? 160 : 380, dp = new Float32Array(DN * 6);
    for (var i = 0; i < DN; i++) { dp[i * 3] = (Math.random() - .5) * 13; dp[i * 3 + 1] = Math.random() * 8; dp[i * 3 + 2] = -Math.random() * GAP; dp[(DN + i) * 3] = dp[i * 3]; dp[(DN + i) * 3 + 1] = dp[i * 3 + 1]; dp[(DN + i) * 3 + 2] = dp[i * 3 + 2] - GAP; }
    var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3));
    var dust = new T.Points(dg, new T.PointsMaterial({ color: 0xffdca4, size: .035, transparent: true, opacity: .75, depthWrite: false }));
    scene.add(dust);

    var dead = false, size = {}, ratio = 1, walked = 0;   /* walked: 0..1, how far through the six rooms we are */
    function track() { return Math.max(1, sec.offsetHeight - stage.clientHeight); }
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight, px = devicePixelRatio || 1; if (!w || !h) return;
      if (size.w === w && size.h === h && size.px === px) return;
      var first = !size.w; size = { w: w, h: h, px: px, wide: w > 860 };
      ratio = Math.min(px, 1.6); rnd.setPixelRatio(ratio); rnd.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      if (first) return;
      /* zooming or resizing changes the page height: stay in the same room, and redraw at once so nothing blinks */
      if (walked > 0 && walked < 1) scrollTo({ top: sec.getBoundingClientRect().top + scrollY + track() * walked, behavior: "instant" });
      rnd.render(scene, cam);
    }
    resize(); addEventListener("resize", resize);

    function still(o) {
      if (o.state) return; o.state = 1;
      blobURL(o.name + ".jpg").then(function (u) {
        var im = new Image(); im.onload = function () {
          if (dead) return;
          var t = new T.Texture(im); t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true;
          rnd.initTexture(t); o.u.a.value = t; o.hasStill = 1; URL.revokeObjectURL(u);
        }; im.src = u;
      }).catch(function () { });
    }
    function film(o) {
      if (o.film) return; o.film = 1;
      blobURL(o.name + ".mp4").then(function (u) {
        if (dead) return;
        var v = doc.createElement("video"); v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = u; o.v = v;
        v.className = "walk-film"; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; stage.appendChild(v);   /* some browsers only play films that are on the page */
        v.addEventListener("playing", function () {
          if (dead || o.on) return; o.on = 1;
          o.u.b.value = new T.VideoTexture(v);
        });
      }).catch(function () { });
    }
    gates.forEach(still);

    var cur = -1, shown = -1, off = 0, lit = -1, slow = .016, seenFrames = 0;
    function near() { return size.wide ? 11.2 : 16.4; }
    function place(p) {                        /* p: 0..N, pauses at each gate, then walks through */
      var i = Math.min(N - 1, Math.floor(p)), t = p - i;
      var go = i === N - 1 ? 0 : smooth(.24, 1, t);
      var enter = i === 0 ? (1 - smooth(0, .3, t)) * 6 : 0;
      return gates[i].z + near() + enter - t * .7 * (1 - go) - go * GAP;
    }
    dots.forEach(function (b, k) {
      b.addEventListener("click", function () {
        var top = sec.getBoundingClientRect().top + scrollY, len = track();
        scrollTo({ top: top + len * (k + .3) / N, behavior: "smooth" });
      });
    });
    function roll(o, now) {                   /* keep asking until the browser lets the film run */
      if (!o.v.paused || o.asking || now < (o.retry || 0)) return;
      o.asking = 1; o.retry = now + 400;
      var pr = o.v.play(), end = function () { o.asking = 0; };
      if (pr && pr.then) pr.then(end, end); else end();
    }
    function tick(dt, now) {
      if (!cv.isConnected) return;
      if (stage.clientWidth !== size.w || stage.clientHeight !== size.h || (devicePixelRatio || 1) !== size.px) resize();
      var r = sec.getBoundingClientRect();
      var seen = r.top < innerHeight && r.bottom > 0;
      if (!seen) { gates.forEach(function (o) { if (o.v && !o.v.paused) o.v.pause(); }); return; }
      walked = clamp(-r.top / track(), 0, 1);
      var want = Math.min(walked, .9999) * N;
      if (cur < 0) cur = want; var gap = want - cur, cap = Math.max(.5, Math.abs(gap) * .7) * dt;   /* a hard flick of the wheel still walks, never teleports */
      cur += clamp(gap * Math.min(1, dt * 4.5), -cap, cap);
      var z = place(cur), front = 0;
      while (front < N - 1 && gates[front].z - .95 > z) front++;
      var d = z - gates[front].z;
      off = smooth(2.5, 10.8, d) * (1 - smooth(near() + 1, GAP - 1.5, d));
      cam.position.set(soft.x * .9 * smooth(2, 10, d), 3.35 - soft.y * .45 + Math.sin(now * .0006) * .05, z);
      cam.lookAt(soft.x * .12, 3.3, z - 9);
      if (size.wide) cam.setViewOffset(size.w, size.h, -size.w * .19 * off, -size.h * .02 * off, size.w, size.h);
      else cam.setViewOffset(size.w, size.h, 0, size.h * .095 * off, size.w, size.h);
      if (front !== lit) {
        lit = front; var mz = gates[front].z - GAP / 2;
        sun.position.set(-20, 27, mz + 24); sun.target.position.set(0, 3, mz); rnd.shadowMap.needsUpdate = true;
      }
      dust.position.z = Math.ceil(z / GAP) * GAP; dust.rotation.z = Math.sin(now * .0001) * .1; dust.position.y = Math.sin(now * .0003) * .3;
      gates.forEach(function (o, k) {
        var dk = z - o.z;
        o.g.visible = k >= front && k <= front + 2;
        /* the picture melts away while its doorway is still in view, so the next room is already there to walk into */
        o.u.fade.value = k === N - 1 ? 1 : smooth(3, near() - 1.6, dk);
        o.pic.visible = o.u.fade.value > .002;
        /* the film of the room we are in plays the whole time its picture can be seen, wherever we stand */
        var play = k === front && o.pic.visible;
        if (k !== front && o.v && o.v.currentTime) { o.v.pause(); o.v.currentTime = 0; o.u.film.value = 0; }
        if (o.hasStill) o.u.still.value = Math.min(1, o.u.still.value + dt * 2);
        if (o.on && (play || o.u.film.value > 0) && k === front) o.u.film.value = Math.min(1, o.u.film.value + dt * 1.6);
        if (k === front || k === front + 1) film(o);
        if (o.v) { if (play) roll(o, now); else if (!o.v.paused) o.v.pause(); }
      });
      var vis = d < near() + 3.4 && d > near() - 3 ? front : -1;
      if (vis !== shown) { shown = vis; caps.forEach(function (c, k) { c.classList.toggle("on", k === vis); }); }
      dots.forEach(function (b, k) { b.setAttribute("aria-current", k === (d < 3 ? Math.min(front + 1, N - 1) : front) ? "true" : "false"); });
      rnd.render(scene, cam);
      /* weaker graphics: trade a little sharpness for a steady walk */
      if (dt < .05) { slow += (dt - slow) * .04; if (++seenFrames > 70 && slow > .0235 && ratio > .9) { ratio *= .82; seenFrames = 0; rnd.setPixelRatio(ratio); rnd.setSize(size.w, size.h, false); rnd.render(scene, cam); } }
    }
    /* draw every room once now, so none has to be prepared mid-walk */
    cam.far = 400; cam.updateProjectionMatrix(); cam.position.set(0, 3.3, 12); rnd.shadowMap.needsUpdate = true;
    rnd.render(scene, cam); cam.far = 90; cam.updateProjectionMatrix();
    ticks.push(tick);
    cv.classList.add("ready");
    cleanups.push(function () { dead = true; removeEventListener("resize", resize); gates.forEach(function (o) { if (o.v) { o.v.pause(); o.v.src = ""; o.v.remove(); } }); rnd.dispose(); rnd.forceContextLoss && rnd.forceContextLoss(); });
  }

  /* ---- signature journeys: a 3D rack you can swipe, drag or key through, endless both ways ---- */
  function rack(main) {
    $$(".rack", main).forEach(function (box) {
      var row = $(".rack-row", box), real = $$(".sig-card", row), n = real.length, MID = 2, SETS = 5;
      /* five sets of the same cards; whenever the row rests, it slips back to the middle set unseen */
      for (var s = 0; s < SETS; s++) if (s !== MID) real.forEach(function (c) {
        var d = c.cloneNode(true); d.setAttribute("aria-hidden", "true"); $$("img", d).forEach(function (i) { i.alt = ""; i.decoding = "sync"; });
        s < MID ? row.insertBefore(d, real[0]) : row.appendChild(d);
      });
      var cards = $$(".sig-card", row), inn = cards.map(function (c) { return $(".sig-in", c); });
      var active = -1, touching = false, still = 0;
      watch([row], function (e, io) { if (!e.isIntersecting) return; io.disconnect(); $$("img", row).forEach(function (i) { i.loading = "eager"; }); });
      function wrap() {
        var by = MID - Math.floor(active / n); if (active < 0 || !by) return 0;
        var set = cards[n].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
        row.scrollTo({ left: row.scrollLeft + by * set, behavior: "instant" }); active += by * n; return by * n;
      }
      row.addEventListener("touchstart", function () { touching = true; if (active < n || active >= n * (SETS - 1)) wrap(); }, { passive: true });
      ["touchend", "touchcancel"].forEach(function (t) { row.addEventListener(t, function (e) { touching = e.touches.length > 0; still = 0; }, { passive: true }); });
      function go(k, how) { if (active >= 0 && (k < n || k >= n * (SETS - 1))) k += wrap(); k = clamp(k, 0, cards.length - 1); var c = cards[k]; row.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2, behavior: how || "smooth" }); }
      $(".rack-prev", box).addEventListener("click", function () { go(active - 1); });
      $(".rack-next", box).addEventListener("click", function () { go(active + 1); });
      row.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); } });
      /* mouse drag */
      var sx = null, sl = 0, moved = 0;
      row.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button) return; sx = e.clientX; sl = row.scrollLeft; moved = 0; });
      row.addEventListener("pointermove", function (e) { if (sx === null) return; moved = Math.abs(e.clientX - sx); if (moved > 4) { row.classList.add("drag"); row.scrollLeft = sl - (e.clientX - sx); } });
      function up(e) {
        if (sx === null) return; var dx = e.clientX - sx; sx = null; var was = row.classList.contains("drag");
        if (was) { var k = active; go(Math.abs(dx) > 50 && k === startK ? k - Math.sign(dx) : k); setTimeout(function () { row.classList.remove("drag"); }, 420); }
        else { var c = e.target.closest && e.target.closest(".sig-card"); if (c) go(cards.indexOf(c)); }
      }
      var startK = 0; row.addEventListener("pointerdown", function () { startK = active; });
      addEventListener("pointerup", function (e) { if (row.isConnected) up(e); });
      row.addEventListener("dragstart", function (e) { e.preventDefault(); });
      go(n * MID + (innerWidth > 860 ? 2 : 0), "instant");
      var lastL = -1, lastW = 0;
      ticks.push(function (dt) {
        if (lastW && row.clientWidth !== lastW && active >= 0) go(active, "instant");
        if (row.scrollLeft === lastL && row.clientWidth === lastW) {
          still += dt; if (still < .16 || touching || sx !== null || row.classList.contains("drag") || !wrap()) return;
        }
        still = 0; lastL = row.scrollLeft; lastW = row.clientWidth;
        var mid = lastL + lastW / 2, best = 0, bd = 1e9;
        cards.forEach(function (c, k) {
          var d = (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth, a = Math.abs(d);
          if (a < bd) { bd = a; best = k; }
          if (reduce) return;
          inn[k].style.willChange = a < 4 ? "" : "auto";
          var q = clamp(d, -2.6, 2.6), aq = Math.abs(q), turn = clamp(q, -1, 1);
          inn[k].style.transform = "perspective(1200px) translate3d(" + (-q * 34) + "px,0," + (-Math.min(aq, 1.6) * 130) + "px) rotateY(" + (-turn * 34) + "deg)";
          inn[k].style.setProperty("--shift", (q * -26).toFixed(1) + "px");
          c.style.zIndex = 20 - Math.round(aq * 4);
        });
        if (best !== active) { active = best; cards.forEach(function (c, k) { c.classList.toggle("on", k % n === best % n); }); }
      });
      /* photo cross-fade on the card in front */
      var timer = setInterval(function () {
        if (!row.isConnected) return clearInterval(timer);
        var c = cards[active], list = c && c.dataset.slides ? c.dataset.slides.split(",") : null;
        var r = row.getBoundingClientRect(); if (!list || reduce || r.top > innerHeight || r.bottom < 0 || doc.hidden) return;
        var at = active % n, nx = (+(real[at].dataset.n || 0) + 1) % list.length; real[at].dataset.n = nx;
        var im = new Image(); im.onload = function () {
          cards.forEach(function (d, k) {      /* every copy of the card shows the same photo */
            if (k % n !== at) return; var pic = $(".sig-pic", d), old = $$("img", pic), ph = im.cloneNode(); ph.alt = ""; ph.decoding = "sync"; ph.className = "fade"; pic.appendChild(ph); void ph.offsetWidth; ph.classList.add("in");
            setTimeout(function () { old.forEach(function (o) { o.remove(); }); }, 1300);
          });
        }; im.src = list[nx];
      }, 3000);
    });
  }

  /* ---- pointer tilt with depth layers ---- */
  function tilt(main) {
    if (!hover || reduce) return;
    $$("[data-tilt]", main).forEach(function (el) {
      var tx = 0, ty = 0, x = 0, y = 0, live = false, amp = +el.dataset.tilt || 9;
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; live = true; });
      el.addEventListener("pointerleave", function () { tx = ty = 0; });
      ticks.push(function (dt) {
        if (!live) return; var k = Math.min(1, dt * 7); x += (tx - x) * k; y += (ty - y) * k;
        el.style.setProperty("--rx", (-y * amp).toFixed(2) + "deg"); el.style.setProperty("--ry", (x * amp).toFixed(2) + "deg");
        el.style.setProperty("--gx", (x * 50 + 50).toFixed(1) + "%"); el.style.setProperty("--gy", (y * 50 + 50).toFixed(1) + "%");
        if (!tx && !ty && Math.abs(x) + Math.abs(y) < .004) live = false;
      });
    });
  }

  /* ---- scroll depth: data-depth="-0.12" moves against the page ---- */
  function depth(main) {
    if (reduce) return;
    var els = $$("[data-depth]", main).map(function (el) { return { el: el, k: +el.dataset.depth, m: +el.dataset.mouse || 0, box: el.parentElement, y: null }; });
    ticks.push(function (dt) {
      var vh = innerHeight, f = innerWidth <= 860 ? .55 : 1;
      els.forEach(function (o) {
        var r = o.box.getBoundingClientRect(); if (r.bottom < -vh * .4 || r.top > vh * 1.4) return;
        var t = (r.top + r.height / 2 - vh / 2) * o.k * f; o.y = o.y === null ? t : o.y + (t - o.y) * Math.min(1, dt * 9);
        o.el.style.translate = (soft.x * o.m).toFixed(1) + "px " + (o.y + soft.y * o.m).toFixed(1) + "px";
      });
    });
  }

  function videos(main) {
    var v = $$("video[data-play]", main); if (!v.length) return;
    var live = [];
    function kick() { if (reduce || doc.hidden) return; live.forEach(function (el) { if (!el.paused) return; var p = el.play(); p && p.catch(function () { }); }); }
    watch(v, function (e) {
      var el = e.target, at = live.indexOf(el);
      if (e.isIntersecting) { if (at < 0) live.push(el); el.muted = true; if (!el.src) el.src = el.dataset.play; kick(); }
      else { if (at >= 0) live.splice(at, 1); if (!el.paused) el.pause(); }
    }, { rootMargin: "15% 0px" });
    /* a film that was refused or paused by the browser starts again at the next chance */
    var again = [[window, "resize"], [window, "pageshow"], [window, "pointerdown"], [doc, "visibilitychange"]];
    again.forEach(function (a) { a[0].addEventListener(a[1], kick); });
    cleanups.push(function () { again.forEach(function (a) { a[0].removeEventListener(a[1], kick); }); });
  }

  function forms(main) {
    $$("form[data-wa]", main).forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var lines = [form.dataset.intro || "Hi Greywave,", ""], groups = {};
        $$("input,select,textarea", form).forEach(function (el) {
          if (el.type === "checkbox") { if (el.checked) (groups[el.dataset.group] = groups[el.dataset.group] || []).push(el.value); }
          else if (el.value.trim()) lines.push((el.dataset.label || el.name) + ": " + el.value.trim());
        });
        Object.keys(groups).forEach(function (g) { lines.push(g + ": " + groups[g].join(", ")); });
        var a = doc.createElement("a"); a.href = waLink(lines.join("\n")); a.target = "_blank"; a.rel = "noopener"; doc.body.appendChild(a); a.click(); a.remove();
      });
    });
  }

  /* ---- start / stop a page ---- */
  var cleanups = [];
  function start() {
    var main = $("#main");
    $$("h1,h2", main).forEach(function (h) { if (!h.closest(".legal")) split(h); });
    $$("[data-wa-msg]").forEach(function (a) { a.href = waLink(a.dataset.waMsg); a.target = "_blank"; a.rel = "noopener"; });
    var rv = $$(".rv,h1,h2", main).filter(function (e) { return !e.closest(".hero"); });
    watch(rv, function (e, io) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }, { rootMargin: "0px 0px -9% 0px", threshold: .05 });
    hero(main); walk(main); rack(main); tilt(main); depth(main); videos(main); forms(main);
    onScroll();
  }
  function stop() { ticks.length = 0; cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) { } }); observers.splice(0).forEach(function (o) { o.disconnect(); }); }

  /* ---- header ---- */
  var nav = $("#nav"), menu = $("#mobileMenu"), burger = $("#burger"), lastY = 0;
  function onScroll() {
    var y = scrollY, h = $(".hero"), edge = h && !reduce ? innerHeight * .55 : 40;
    nav.classList.toggle("solid", y > edge); root.classList.toggle("moved", y > edge); root.classList.toggle("scrolled", y > 16);
    nav.classList.toggle("away", y > edge + 200 && y > lastY + 2 ? true : y < lastY - 2 || y < edge + 200 ? false : nav.classList.contains("away"));
    lastY = y;
  }
  addEventListener("scroll", onScroll, { passive: true });
  function setMenu(open) {
    menu.classList.toggle("open", open); menu.inert = !open; root.classList.toggle("menu-lock", open); burger.setAttribute("aria-expanded", open);
    if (open) $("#mmClose").focus(); else if (doc.activeElement === doc.body) burger.focus({ preventScroll: true });
  }
  menu.inert = true;
  burger.addEventListener("click", function () { setMenu(true); });
  $("#mmClose").addEventListener("click", function () { setMenu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });
  addEventListener("resize", function () { if (innerWidth > 1000 && menu.classList.contains("open")) setMenu(false); });
  var yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

  /* ---- walk between pages through the arch (falls back to normal links) ---- */
  var pageOf = function (u) { return u.pathname.split("/").pop().replace(/\.html$/, "") || "index"; };
  var here = doc.body.dataset.page || pageOf(location), busy = false;
  function mark() { $$(".nav-links a,.mm-links a").forEach(function (a) { var on = pageOf(new URL(a.getAttribute("href"), doc.baseURI)) === here; a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); }); }
  function jump(hash) { lastY = 1e9; var t = hash && doc.getElementById(hash.slice(1)); if (t) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: "instant" }); else scrollTo({ top: 0, behavior: "instant" }); }
  /* Cloudflare hides email addresses in the page source and only restores them on a full load, so restore them here too */
  function mails(box) {
    var read = function (h) { var k = parseInt(h.substr(0, 2), 16), s = ""; for (var i = 2; i < h.length; i += 2) s += "%" + ("0" + (parseInt(h.substr(i, 2), 16) ^ k).toString(16)).slice(-2); return decodeURIComponent(s); };
    $$("[data-cfemail]", box).forEach(function (e) { try { e.replaceWith(doc.createTextNode(read(e.dataset.cfemail))); } catch (x) { } });
    $$("a[href*='/cdn-cgi/l/email-protection#']", box).forEach(function (e) { try { e.setAttribute("href", "mailto:" + read(e.getAttribute("href").split("#")[1])); } catch (x) { } });
  }
  function visit(href, push) {
    if (busy) return; busy = true;
    var u = new URL(href, doc.baseURI), get = fetch(u.href.split("#")[0]).then(function (r) { if (!r.ok) throw 0; return r.text(); });
    get.catch(function () { });
    gateTo(false, 520, function () {
      get.then(function (html) {
        var d = new DOMParser().parseFromString(html, "text/html"), m = d.getElementById("main"); if (!m) throw 0; mails(m);
        stop(); $("#main").replaceWith(doc.importNode(m, true));
        doc.title = d.title; root.classList.remove("ready");
        if (push) try { history.pushState({ gw: 1 }, "", u.href); } catch (e) { }
        here = pageOf(u); mark(); nav.classList.remove("away"); lastY = 0;
        jump(u.hash); start(); requestAnimationFrame(function () { jump(u.hash); });
        setTimeout(function () { root.classList.add("ready"); }, 260);
        gateTo(true, 950); busy = false;
        var h = $("#main"); h.tabIndex = -1; h.focus({ preventScroll: true });
      }).catch(function () { busy = false; location.href = u.href; });
    });
  }
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    var raw = a.getAttribute("href"); if (raw === "#") { e.preventDefault(); return; }
    if (raw[0] === "#") { var t = doc.getElementById(raw.slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); } return; }
    if (!/^\/([\w-]+)?(#.*)?$/.test(raw)) return;
    e.preventDefault(); if (menu.classList.contains("open")) setMenu(false);
    if (pageOf(new URL(raw, doc.baseURI)) === here && raw.indexOf("#") < 0) { scrollTo({ top: 0, behavior: "smooth" }); return; }
    visit(raw, true);
  });
  addEventListener("popstate", function () { if (pageOf(location) !== here) visit(location.href, false); });

  /* ---- go ---- */
  mark(); start(); requestAnimationFrame(loop);
  if (location.hash && doc.getElementById(location.hash.slice(1))) setTimeout(function () { jump(location.hash); }, 60);
  var seen; try { seen = sessionStorage.getItem("gw-in"); sessionStorage.setItem("gw-in", "1"); } catch (e) { }
  var wait = seen || here !== "index" ? 120 : 1150;
  if (gatePortal && !reduce) gatePortal.draw(0);
  if (gate) gate.classList.add(wait > 500 ? "first" : "quick");
  setTimeout(function () { gate && gate.classList.add("go"); gateTo(true, wait > 500 ? 1500 : 900, function () { gate && gate.classList.add("done"); }); }, reduce ? 0 : wait);
  setTimeout(function () { root.classList.add("ready"); }, reduce ? 0 : wait + 350);
})();
