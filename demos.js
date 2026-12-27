/* Simulaciones de los proyectos. Cada una recibe el tamaño y devuelve cómo avanzar, dibujar y responder. */
(() => {
  const MAR = "#0b3fa0", CIELO = "#86cbf0", TINTA = "#071a3d", AMARILLO = "#ffd000", ROJO = "#d8232f";
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), GR = 180 / Math.PI;
  const num = v => (Math.round(v) || 0).toString().replace("-", "−");

  // Ajustes del control del cohete. control.js los cambia en directo.
  window.PID = { kp: 1, kd: .32, tope: .5 };

  const DEMOS = {
    cohete() {
      let a = .12, w = 0, g = 0, t = 0, empuje = 0, lado = 1;
      const empujar = s => { w += 2.1 * s; empuje = s; };
      return {
        get boton() { return Math.abs(a) > 1.3 ? "Volver a lanzar" : "Empujar el cohete"; },
        pulsar() { if (Math.abs(a) > 1.3) { a = .12; w = g = 0; } else { empujar(lado); lado = -lado; } },
        toque(x, y, W) { empujar(x < W / 2 ? 1 : -1); },
        paso(dt) {
          t += dt;
          const { kp, kd, tope } = window.PID, orden = lim(kp * a + kd * w, -tope, tope); g += (orden - g) * Math.min(1, dt * 14);
          w += (5 * Math.sin(a) - 24 * Math.sin(g) + Math.sin(t * 1.7) * .35 + Math.sin(t * 4.1) * .3) * dt; w = lim(w, -9, 9); a += w * dt; if (Math.abs(a) > Math.PI) a -= Math.sign(a) * 2 * Math.PI;
          empuje *= .93;
        },
        dibujar(c, W, H) {
          c.fillStyle = MAR; c.fillRect(0, 0, W, H);
          const s = Math.min(H / 330, W / 250); c.save(); c.translate(W / 2, H * .43); c.scale(s, s);
          c.setLineDash([6, 8]); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -135); c.lineTo(0, 185); c.stroke(); c.setLineDash([]);
          c.rotate(a);
          c.save(); c.translate(0, 78); c.rotate(g * 1.3);
          const f = 62 + Math.sin(t * 47) * 7 + Math.sin(t * 31) * 6;
          c.fillStyle = ROJO; c.beginPath(); c.moveTo(-15, 16); c.quadraticCurveTo(-17, 50, 0, 24 + f); c.quadraticCurveTo(17, 50, 15, 16); c.fill();
          c.fillStyle = AMARILLO; c.beginPath(); c.moveTo(-8, 16); c.quadraticCurveTo(-9, 38, 0, 14 + f * .6); c.quadraticCurveTo(9, 38, 8, 16); c.fill();
          c.fillStyle = TINTA; c.beginPath(); c.moveTo(-9, -4); c.lineTo(9, -4); c.lineTo(17, 18); c.lineTo(-17, 18); c.fill(); c.restore();
          c.fillStyle = ROJO; [-1, 1].forEach(l => { c.beginPath(); c.moveTo(22 * l, 32); c.lineTo(48 * l, 84); c.lineTo(22 * l, 74); c.fill(); });
          c.fillStyle = "#fff"; c.fillRect(-23, -70, 46, 148);
          c.fillStyle = AMARILLO; c.fillRect(-23, -18, 46, 16);
          c.fillStyle = ROJO; c.beginPath(); c.moveTo(-23, -70); c.quadraticCurveTo(-20, -112, 0, -130); c.quadraticCurveTo(20, -112, 23, -70); c.fill();
          c.restore();
        },
        lectura: () => `Inclinación ${num(a * GR)}°, tobera ${num(-g * GR)}°`,
      };
    },

    presencia() {
      let t = 0, y = .1, meta = .5, manual = 0, cerca = 0, x = .5;
      return {
        boton: "Cruzar la sala", pulsar() { manual = 3; meta = y > .5 ? .1 : .9; },
        puntero(px, py, W, H) { manual = 2.5; x = lim(px / W, .22, .78); meta = lim(py / H / .74, .05, .95); },
        paso(dt) {
          t += dt; manual -= dt; if (manual <= 0) meta = .5 - .42 * Math.cos(t * .55);
          y += (meta - y) * Math.min(1, dt * 3.2);
          cerca += (Math.exp(-(((y - .5) / .13) ** 2)) - cerca) * Math.min(1, dt * 9);
        },
        dibujar(c, W, H) {
          const h = H * .74, m = h / 2, ax = W * .1, bx = W * .9, r = h * .085;
          c.fillStyle = AMARILLO; c.fillRect(0, 0, W, h);
          c.save(); c.beginPath(); c.rect(0, 0, W, h); c.clip(); c.lineWidth = 2; c.strokeStyle = TINTA;
          const paso = W * .065;
          for (let i = 0; i < 14; i++) {
            const rr = (i + t * 1.6 % 1) * paso; if (rr < 12) continue;
            c.globalAlpha = lim(1 - rr / (W * .92), 0, 1);
            c.beginPath();
            for (let k = -22; k <= 22; k++) {
              const an = k / 22 * .62, px = ax + Math.cos(an) * rr, py = m + Math.sin(an) * rr;
              const sombra = px > x * W ? Math.exp(-(((py - y * h) / (r * 1.7)) ** 2)) : 0;
              c.lineTo(px + sombra * Math.sin(k * 2.3 + t * 9) * 11, py);
            }
            c.stroke();
          }
          c.restore(); c.globalAlpha = 1;
          c.fillStyle = TINTA; c.fillRect(ax - 22, m - 17, 26, 34); c.fillRect(bx - 4, m - 17, 26, 34);
          const luz = cerca > .3; c.fillStyle = luz ? ROJO : "#fff"; c.beginPath(); c.arc(bx + 9, m, 7, 0, 7); c.fill();
          c.fillStyle = MAR; c.beginPath(); c.ellipse(x * W, y * h, r * .72, r * 1.25, 0, 0, 7); c.fill();
          c.fillStyle = "#fff"; c.beginPath(); c.arc(x * W, y * h, r * .52, 0, 7); c.fill();
          c.fillStyle = TINTA; c.fillRect(0, h, W, H - h);
          const n = 52, bw = W / n;
          for (let i = 0; i < n; i++) {
            const base = .55 + .22 * Math.sin(i * .32) + .02 * Math.sin(t * 6 + i);
            const v = lim(base - cerca * (.25 + .28 * Math.sin(i * 1.9 + t * 8)), .06, .95);
            c.fillStyle = luz ? ROJO : CIELO; c.fillRect(i * bw + 1, H - v * (H - h), bw - 2, v * (H - h));
          }
        },
        lectura: () => cerca > .3 ? "Presencia detectada" : "Sala vacía",
      };
    },

    sombrilla() {
      let hora = 9, meta = 9, manual = 0;
      const elev = h => Math.sin((h - 7) / 12 * Math.PI) * 1.2, ang = h => Math.PI * (h - 7) / 12;
      return {
        boton: "Avanzar una hora", pulsar() { manual = 5; meta = meta >= 17 ? 8 : meta + 1; },
        puntero(px, py, W) { manual = 4; meta = lim(8 + px / W * 10, 8, 18); },
        paso(dt) {
          manual -= dt; if (manual <= 0) { meta += dt * .55; if (meta > 18) meta = 8; }
          hora += (meta - hora) * Math.min(1, dt * 4);
        },
        dibujar(c, W, H) {
          const suelo = H * .84, L = Math.min(H * .46, W * .29), e = ang(hora), alto = lim(elev(hora) / 1.2, 0, 1);
          c.fillStyle = CIELO; c.fillRect(0, 0, W, H); c.fillStyle = AMARILLO; c.fillRect(0, suelo, W, H - suelo);
          // El sol y el poste comparten dirección: por eso la sombra no se mueve.
          const dx = -Math.cos(e), dy = -Math.sin(e), k = Math.min(W * .44, H * .74), cx = W / 2;
          const sx = cx + dx * k * (W > H * 1.3 ? 1.25 : 1), sy = suelo + dy * H * .72, l = Math.hypot(sx - cx, sy - suelo), ux = (sx - cx) / l, uy = (sy - suelo) / l;
          c.strokeStyle = "#fff"; c.lineWidth = 2; c.setLineDash([5, 8]);
          const R = Math.min(H * .2, W * .19), nx = -uy, ny = ux;
          c.beginPath(); [-1, 0, 1].forEach(s => { c.moveTo(sx, sy); c.lineTo(cx + ux * L + nx * R * s, suelo + uy * L + ny * R * s); }); c.stroke(); c.setLineDash([]);
          c.fillStyle = "#fff"; c.beginPath(); c.arc(sx, sy, H * .075, 0, 7); c.fill();
          c.fillStyle = TINTA; const an = lim(R / Math.max(.35, Math.abs(uy)), 0, R * 2.2); c.fillRect(cx - an, suelo, an * 2, 9);
          c.strokeStyle = TINTA; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, suelo); c.lineTo(cx + ux * L, suelo + uy * L); c.stroke();
          c.save(); c.translate(cx + ux * L, suelo + uy * L); c.rotate(Math.atan2(uy, ux) + Math.PI / 2);
          for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#fff" : ROJO; c.beginPath(); c.moveTo(0, -R * .5); c.lineTo(-R + i * R / 3, 4); c.lineTo(-R + (i + 1) * R / 3, 4); c.fill(); }
          c.restore();
        },
        lectura: () => { const m = Math.floor(hora * 60 / 10) * 10; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}, poste a ${num(Math.asin(lim(Math.sin(ang(hora)), 0, 1)) * GR)}°`; },
      };
    },

    granja() {
      let t = 0, dir = .25, meta = .25, giro = 0, pot = 0;
      const T = [[.3, .5], [.5, .52], [.7, .5], [.42, .3]].map(([x, y]) => ({ x, y, v: 1 }));
      const gotas = Array.from({ length: 70 }, () => ({ x: Math.random() * 1.8, y: Math.random(), v: .7 + Math.random() * .6 }));
      const AS = 1.8, r0 = .075;
      // Déficit de Jensen: la estela se ensancha y se recupera con la distancia.
      const vel = (i, q) => { let s = 0; const cx = Math.cos(dir), cy = Math.sin(dir);
        q.forEach((o, j) => { if (j === i) return; const dx = (q[i].x - o.x) * AS, dy = q[i].y - o.y, d = dx * cx + dy * cy, l = Math.abs(-dx * cy + dy * cx); if (d <= 0) return; const r = r0 + .09 * d; s += ((.62 / (1 + .09 * d / r0) ** 2) * lim((r + r0 - l) / (r0 * 1.2), 0, 1)) ** 2; });
        return 1 - Math.min(.9, Math.sqrt(s)); };
      const total = q => q.reduce((s, _, i) => s + vel(i, q) ** 3, 0) / q.length;
      const separa = q => q.every((a, i) => q.every((b, j) => j <= i || Math.hypot((a.x - b.x) * AS, a.y - b.y) > .24));
      return {
        boton: "Cambiar el viento", pulsar() { meta += 1.1 + Math.random() * .9; }, toque() { this.pulsar(); },
        paso(dt) {
          t += dt; dir += (meta - dir) * Math.min(1, dt * 2.5); giro += dt * 7;
          for (let k = 0; k < 6; k++) {
            const i = Math.floor(Math.random() * T.length), q = T.map(o => ({ ...o })), an = Math.random() * 6.3;
            q[i].x = lim(q[i].x + Math.cos(an) * .004, .1, .9); q[i].y = lim(q[i].y + Math.sin(an) * .007, .17, .83);
            if (total(q) >= total(T) && separa(q)) { T[i].x = q[i].x; T[i].y = q[i].y; }
          }
          pot += (total(T) - pot) * Math.min(1, dt * 5);
          for (const g of gotas) { g.x = (g.x + Math.cos(dir) * g.v * dt * .45 + AS) % AS; g.y = (g.y + Math.sin(dir) * g.v * dt * .45 + 1) % 1; }
        },
        dibujar(c, W, H) {
          c.fillStyle = MAR; c.fillRect(0, 0, W, H); const X = x => x * W, Y = y => y * H, R = r0 * H;
          c.fillStyle = "#07317f";
          for (const o of T) { c.save(); c.translate(X(o.x), Y(o.y)); c.rotate(dir); const l = H * .9; c.beginPath(); c.moveTo(0, -R); c.lineTo(l, -R - l * .09); c.lineTo(l, R + l * .09); c.lineTo(0, R); c.fill(); c.restore(); }
          c.strokeStyle = CIELO; c.lineWidth = 2; c.beginPath();
          for (const g of gotas) { const x = X(g.x / AS), y = Y(g.y), l = 16 * g.v; c.moveTo(x, y); c.lineTo(x - Math.cos(dir) * l, y - Math.sin(dir) * l); } c.stroke();
          for (const o of T) {
            c.save(); c.translate(X(o.x), Y(o.y)); c.fillStyle = AMARILLO; c.beginPath(); c.arc(0, 0, R * .8, 0, 7); c.fill();
            c.rotate(dir); c.fillStyle = TINTA; c.fillRect(-R * .25, -4, R * .85, 8);
            c.fillStyle = "#fff"; const a = Math.abs(Math.cos(giro + o.x * 9)) * .75 + .55; c.fillRect(-R * .38, -R * 1.25 * a, 5, R * 2.5 * a); c.restore();
          }
        },
        lectura: () => `Potencia aprovechada: ${num(pot * 100)} %`,
      };
    },
  };

  window.montarDemo = (nombre, figura) => {
    if (!DEMOS[nombre]) return console.warn(`No existe la demo "${nombre}". Opciones: ${Object.keys(DEMOS).join(", ")}`);
    const d = DEMOS[nombre](), canvas = document.createElement("canvas"), pie = document.createElement("figcaption");
    const boton = document.createElement("button"), sal = document.createElement("output"), c = canvas.getContext("2d");
    boton.type = "button"; boton.textContent = d.boton; sal.setAttribute("aria-live", "off"); pie.append(boton, sal); canvas.setAttribute("aria-hidden", "true"); figura.append(canvas, pie);
    const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let W = 0, H = 0, visible = false, antes = 0, id = 0, vida = 0;
    const pintar = () => { if (W) { d.dibujar(c, W, H); const l = d.lectura(); if (sal.textContent !== l) sal.textContent = l; if (boton.textContent !== d.boton) boton.textContent = d.boton; } };
    const ciclo = ahora => {
      const dt = Math.min((ahora - antes) / 1000, .05); antes = ahora; vida -= dt;
      for (let i = 0; i < 3; i++) d.paso(dt / 3); pintar();
      id = visible && (!quieto || vida > 0) ? requestAnimationFrame(ciclo) : 0;
    };
    const arrancar = () => { if (!id && visible && (!quieto || vida > 0)) { antes = performance.now(); id = requestAnimationFrame(ciclo); } };
    const actuar = fn => { vida = 4; fn(); arrancar(); };
    const medir = new ResizeObserver(() => { const k = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * k; canvas.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); pintar(); });
    medir.observe(canvas);
    const mirar = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; arrancar(); }); mirar.observe(canvas);
    boton.addEventListener("click", () => actuar(() => d.pulsar()));
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, W, H]; };
    if (d.toque) canvas.addEventListener("click", e => actuar(() => d.toque(...pos(e))));
    if (d.puntero) ["pointermove", "pointerdown"].forEach(n => canvas.addEventListener(n, e => actuar(() => d.puntero(...pos(e)))));
  };
})();
