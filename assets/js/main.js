/* Casca: a garrafa é desenhada em canvas, sem imagens e sem WebGL. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var AMBER = "#ffb22e";
  var BONE = "#e9efe8";

  /* ---------- Cor ---------- */
  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /* t > 0 clareia em direção ao branco; t < 0 escurece em direção ao preto */
  function shade(hex, t) {
    var c = hexToRgb(hex), target = t < 0 ? 0 : 255, a = Math.abs(t);
    return "rgb(" + c.map(function (v) { return Math.round(v + (target - v) * a); }).join(",") + ")";
  }
  function cylinder(ctx, x0, x1, hex) {
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, shade(hex, -0.5));
    g.addColorStop(0.16, shade(hex, -0.12));
    g.addColorStop(0.36, shade(hex, 0.3));
    g.addColorStop(0.52, shade(hex, 0.06));
    g.addColorStop(0.84, shade(hex, -0.38));
    g.addColorStop(1, shade(hex, -0.6));
    return g;
  }

  /* ---------- Silhueta da garrafa ---------- */
  function silhouette(cx, top, w, h) {
    var neck = w * 0.56, neckH = 34, shoulder = 64, r = 26;
    var p = new Path2D();
    p.moveTo(cx - neck / 2, top);
    p.lineTo(cx - neck / 2, top + neckH);
    p.quadraticCurveTo(cx - w / 2, top + neckH, cx - w / 2, top + neckH + shoulder);
    p.lineTo(cx - w / 2, top + h - r);
    p.quadraticCurveTo(cx - w / 2, top + h, cx - w / 2 + r, top + h);
    p.lineTo(cx + w / 2 - r, top + h);
    p.quadraticCurveTo(cx + w / 2, top + h, cx + w / 2, top + h - r);
    p.lineTo(cx + w / 2, top + neckH + shoulder);
    p.quadraticCurveTo(cx + w / 2, top + neckH, cx + neck / 2, top + neckH);
    p.lineTo(cx + neck / 2, top);
    p.closePath();
    return p;
  }

  var dotPattern = null;
  function getDots(ctx) {
    if (dotPattern) return dotPattern;
    var c = document.createElement("canvas");
    c.width = c.height = 8;
    var k = c.getContext("2d");
    k.fillStyle = "rgba(233,239,232,0.55)";
    k.fillRect(2, 2, 3, 3);
    dotPattern = ctx.createPattern(c, "repeat");
    return dotPattern;
  }

  /* Espaço lógico 900 x 800. `view` escolhe o recorte que cabe no canvas. */
  var LW = 900, LH = 800;

  function drawFlask(canvas, o) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    var v = o.view || { x: 0, y: 0, w: LW, h: LH };
    var s = Math.min(cw / v.w, ch / v.h);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.translate((cw - v.w * s) / 2 - v.x * s, (ch - v.h * s) / 2 - v.y * s);
    ctx.scale(s, s);

    var e = o.e || 0;                 /* 0 montada, 1 aberta */
    var k = o.k || 1;                 /* fator de altura (tamanho) */
    var cx = LW / 2, top = 170 + (1 - k) * 140, h = 540 * k;
    var spread = 270 * e;
    var sc = 1 - 0.16 * e;
    var floatY = o.float || 0;

    ctx.translate(0, floatY);

    function layer(idx, x, topAdj, hAdj, w, paint) {
      var dim = o.active >= 0 && e > 0.2 && o.active !== idx ? 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = dim;
      ctx.translate(x, top + h / 2);
      ctx.scale(sc, sc);
      ctx.translate(-x, -(top + h / 2));
      var path = silhouette(x, top + topAdj, w, h - hAdj);
      paint(path, x, w);
      if (o.active === idx && e > 0.2) {
        ctx.lineWidth = 4; ctx.strokeStyle = AMBER; ctx.stroke(path);
      }
      ctx.restore();
    }

    /* núcleo de inox, à direita quando aberta */
    layer(2, cx + spread, 30, 40, 128, function (path, x, w) {
      ctx.fillStyle = cylinder(ctx, x - w / 2, x + w / 2, "#aab6bd");
      ctx.fill(path);
    });
    /* câmara de vácuo, no centro */
    layer(1, cx, 14, 20, 148, function (path, x, w) {
      ctx.fillStyle = "rgba(157,181,171,0.16)"; ctx.fill(path);
      ctx.fillStyle = getDots(ctx); ctx.fill(path);
      ctx.lineWidth = 2; ctx.strokeStyle = "rgba(233,239,232,0.7)"; ctx.stroke(path);
    });
    /* casca externa, à esquerda quando aberta */
    layer(0, cx - spread, 0, 0, 170, function (path, x, w) {
      ctx.fillStyle = cylinder(ctx, x - w / 2, x + w / 2, o.shell || "#1f5a47");
      ctx.fill(path);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x - w / 2 + 14, top + 110, 7, h - 170);
    });

    /* tampa: sobe quando a garrafa abre */
    var capW = 112, capH = 58, capX = cx - spread;
    var capY = top - capH - 70 * e;
    ctx.save();
    ctx.globalAlpha = o.active >= 0 && e > 0.2 ? 0.45 : 1;
    ctx.fillStyle = cylinder(ctx, capX - capW / 2, capX + capW / 2, shade(o.shell || "#1f5a47", -0.25));
    ctx.fillRect(capX - capW / 2, capY, capW, capH);
    ctx.fillStyle = AMBER;
    ctx.fillRect(capX - capW / 2, capY + capH - 14, capW, 8);
    ctx.restore();

    /* base de pixels sob a garrafa montada */
    ctx.globalAlpha = 0.25 * (1 - e);
    ctx.fillStyle = BONE;
    for (var i = -6; i <= 6; i++) ctx.fillRect(cx + i * 16 - 6, top + h + 14, 12, 6);
    ctx.globalAlpha = 1;
  }

  var COLORS = [
    { nome: "Floresta", hex: "#1f5a47" },
    { nome: "Grafite", hex: "#33383d" },
    { nome: "Cobalto", hex: "#2f4fd0" },
    { nome: "Âmbar", hex: "#d98f12" }
  ];
  var HERO_VIEW = { x: 255, y: 40, w: 390, h: 760 };

  /* ---------- Hero: flutua e inclina com o mouse ---------- */
  function hero() {
    var canvas = qs("#hero-flask");
    var state = { e: 0, active: -1, shell: COLORS[0].hex, view: HERO_VIEW, float: 0 };
    var running = true;

    function frame(t) {
      state.float = reduce ? 0 : Math.sin(t / 900) * 8;
      if (running) drawFlask(canvas, state);
      requestAnimationFrame(frame);
    }
    drawFlask(canvas, state);
    window.addEventListener("resize", function () { drawFlask(canvas, state); });
    if (!reduce) {
      requestAnimationFrame(frame);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { running = en[0].isIntersecting; }).observe(canvas);
      }
    }
  }

  /* ---------- Cena: o scroll abre a garrafa ---------- */
  function scene() {
    var section = qs("#tecnologia");
    var canvas = qs("#scene-flask");
    var items = qsa(".layer");
    var state = { e: 0, active: -1, shell: COLORS[0].hex, view: { x: 40, y: 60, w: 820, h: 700 } };

    function render() { drawFlask(canvas, state); }
    function ease(x) { return x * x * (3 - 2 * x); }

    function setProgress(p) {
      state.e = ease(Math.min(1, p / 0.22));
      var idx = p < 0.4 ? 0 : p < 0.7 ? 1 : 2;
      state.active = state.e > 0.2 ? idx : -1;
      items.forEach(function (el, i) { el.classList.toggle("is-on", i === idx); });
      render();
    }

    if (reduce || !window.gsap || !window.ScrollTrigger) {
      section.classList.add("scene--static");
      items.forEach(function (el) { el.classList.add("is-on"); });
      state.e = 1;
      render();
      window.addEventListener("resize", render);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({
      trigger: section,
      start: "top top+=64",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) { setProgress(self.progress); }
    });
    setProgress(0);
    window.addEventListener("resize", render);
  }

  /* ---------- Escolha ---------- */
  function pick() {
    var canvas = qs("#pick-flask");
    var box = qs("#swatches"), sizes = qs("#sizes");
    var nome = qs("#cor-nome"), preco = qs("#preco");
    var status = qs("#status"), bagN = qs("#bag-n"), add = qs("#add");
    var SIZES = [
      { label: "500 ml", k: 0.88, preco: "R$ 189" },
      { label: "750 ml", k: 1, preco: "R$ 229" }
    ];
    var cor = COLORS[0], tam = SIZES[1], bag = 0;
    var state = { e: 0, active: -1, shell: cor.hex, k: tam.k, view: { x: 255, y: 40, w: 390, h: 760 } };

    function press(group, active) {
      qsa("button", group).forEach(function (b) { b.setAttribute("aria-pressed", String(b === active)); });
    }
    function render() {
      state.shell = cor.hex; state.k = tam.k;
      nome.textContent = cor.nome;
      preco.textContent = tam.preco;
      drawFlask(canvas, state);
    }

    COLORS.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "swatch";
      b.style.background = c.hex;
      b.setAttribute("aria-label", c.nome);
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", function () { cor = c; press(box, b); render(); });
      box.appendChild(b);
    });
    SIZES.forEach(function (sz) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "size"; b.textContent = sz.label;
      b.setAttribute("aria-pressed", String(sz === tam));
      b.addEventListener("click", function () { tam = sz; press(sizes, b); render(); });
      sizes.appendChild(b);
    });

    add.addEventListener("click", function () {
      bag += 1;
      bagN.textContent = "(" + bag + ")";
      status.textContent = "Casca " + cor.nome + " de " + tam.label + " na sacola de demonstração. Nada foi cobrado.";
    });

    window.addEventListener("resize", render);
    render();
  }

  hero();
  scene();
  pick();
})();
