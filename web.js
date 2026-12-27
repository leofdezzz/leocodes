(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], raiz = document.documentElement;
  const nodo = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
  const quieto = matchMedia("(prefers-reduced-motion:reduce)");
  const viento = { v: 12 };

  // ── Fondo: mar tramado con una matriz de Bayer ──
  const fondo = (() => {
    const c = $("#fondo"), gl = c.getContext("webgl"); if (!gl) return { color() {} };
    const p = gl.createProgram();
    const F = `precision highp float;uniform vec2 r;uniform float t;uniform vec3 a,b;
      float bay(vec2 q){float v=0.;float k=16.;for(int i=0;i<3;i++){vec2 m=mod(q,2.);k*=.25;v+=(m.x==m.y?(m.x>.5?1.:0.):(m.x>.5?2.:3.))*k;q=floor(q*.5);}return(v+.5)/21.;}
      void main(){vec2 q=gl_FragCoord.xy;vec2 u=q/r;float h=.62;float l;
      if(u.y>h){float s=length((u-vec2(.76,h+.13))*vec2(r.x/r.y,1.));l=.38+.42*(1.-(u.y-h)/(1.-h));if(s<.15)l=1.1;}
      else{float z=.1/(h-u.y+.035);float x=(u.x-.5)*r.x/r.y*z*9.;float y=z*16.;
      float w=sin(x*.8+y*1.9+t)+.6*sin(x*2.1-y*1.2+t*1.4)+.4*sin(x*-1.3+y*3.7+t*.8);
      l=.3+.17*w+.25*exp(-pow((u.x-.76)*5.,2.))*smoothstep(-.3,1.4,w);}
      gl_FragColor=vec4(mix(a,b,step(bay(q),l)),1.);}`;
    [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, F]].forEach(([k, s]) => { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(p, n), R = u("r"), T = u("t"), A = u("a"), B = u("b"); let t = 3, antes = 0;
    const pinta = () => { gl.uniform1f(T, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const mide = () => { c.width = Math.ceil(innerWidth / 3); c.height = Math.ceil(innerHeight / 3); gl.viewport(0, 0, c.width, c.height); gl.uniform2f(R, c.width, c.height); pinta(); };
    const rgb = v => { const h = getComputedStyle(raiz).getPropertyValue(v).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
    const color = () => { gl.uniform3f(A, ...rgb("--fondo-a")); gl.uniform3f(B, ...rgb("--fondo-b")); pinta(); };
    addEventListener("resize", mide); mide(); color();
    // A 15 imágenes por segundo: el tramado queda mejor y casi no gasta batería.
    const ciclo = a => { if (a - antes > 64) { t += Math.min(.1, (a - antes) / 1000) * (.35 + viento.v / 28); antes = a; pinta(); } requestAnimationFrame(ciclo); };
    if (!quieto.matches) requestAnimationFrame(ciclo);
    return { color };
  })();

  // ── Temas ──
  const TEMAS = { estrecho: "Estrecho", noche: "Noche", levante: "Levante" };
  const ponerTema = t => { raiz.dataset.tema = t; try { localStorage.tema = t; } catch { } fondo.color(); };
  const rotarTema = () => { const k = Object.keys(TEMAS); ponerTema(k[(Math.max(0, k.indexOf(raiz.dataset.tema)) + 1) % k.length]); };
  $("#b-tema").addEventListener("click", rotarTema);

  // ── Inicio ──
  $$("[data-demo]").forEach(f => window.montarDemo(f.dataset.demo, f));
  const PID = window.PID, num = (k, nombre, max) => window.ajuste({ nombre, valor: PID[k], min: 0, max, alCambiar: v => { PID[k] = v; } });
  const R = window.resaltar;
  $("#pid").append(
    R("// Este código mantiene recto el cohete.\n// Arrastra los números y mira qué pasa.\n\nconst kp   = "), num("kp", "kp, fuerza de la corrección", 2),
    R(";  // corrige la inclinación\nconst kd   = "), num("kd", "kd, freno del giro", 1),
    R(";  // frena el giro\nconst tope = "), num("tope", "Giro máximo de la tobera", 1),
    R(";  // giro máximo de la tobera\n\nfunction corregir(angulo, giro) {\n  const orden = kp * angulo + kd * giro;\n  return limitar(orden, -tope, tope);\n}"));

  const inicio = new Escritorio($("#inicio"), { d: "h", r: .57, a: { d: "v", r: .66, a: "nombre", b: "sistema" }, b: { d: "v", r: .54, a: "cohete", b: "pid" } });
  inicio.todas = ["nombre", "cohete", "pid", "sistema"];
  const proyectos = new Escritorio($("#proyectos"), {});
  // Las capturas son apaisadas y van arriba; las simulaciones ocupan una columna.
  const REPARTO = {
    captura: () => ({ d: "h", r: .2, a: "lista", b: { d: "v", r: .54, a: "visual", b: { d: "h", r: .5, a: "leeme", b: "codigo" } } }),
    demo: () => ({ d: "h", r: .2, a: "lista", b: { d: "h", r: .52, a: { d: "v", r: .46, a: "leeme", b: "codigo" }, b: "visual" } }),
  };
  let reparto = "";
  const sobre = new Escritorio($("#sobre-mi"), { d: "h", r: .56, a: "sobre", b: { d: "v", r: .5, a: "contacto", b: "atajos" } });

  // ── Proyectos ──
  const P = window.PROYECTOS, botones = [], hechos = new Map(); let actual = -1, turno = 0;
  const contenido = p => {
    if (hechos.has(p)) return hechos.get(p);
    const l = nodo("div", { className: "prosa" }, nodo("h3", { textContent: p.nombre }), nodo("p", { textContent: p.texto })), r = { leeme: l };
    if (p.hecho) l.append(nodo("p", { className: "hecho", textContent: "Hecho con " + p.hecho }));
    if (p.enlaces) l.append(nodo("p", { className: "enlaces" }, ...Object.entries(p.enlaces).map(([textContent, href]) => nodo("a", { href, textContent }))));
    if (p.codigo) { r.codigo = nodo("pre", { className: "codigo", tabIndex: 0 }, R(p.codigo)); r.codigo.setAttribute("aria-label", "Fragmento de " + (p.archivo || p.nombre)); }
    if (p.demo) { r.visual = nodo("figure", { className: "demo" }); window.montarDemo(p.demo, r.visual); }
    else if (p.imagen) r.visual = nodo("img", { className: "captura", src: p.imagen, alt: p.alt || "" });
    hechos.set(p, r); return r;
  };
  async function elegir(i, animar = true) {
    if (i === actual) { if (animar) proyectos.abrirTodas(proyectos.todas); return; }
    actual = i; proyectos.turno = (proyectos.turno || 0) + 1; const mio = ++turno, p = P[i], c = contenido(p);
    botones.forEach((b, k) => k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    proyectos.todas = ["lista", "leeme", ...["visual", "codigo"].filter(k => c[k])];
    if (animar) await Promise.all(["codigo", "visual", "leeme"].map(id => proyectos.cerrar(id, false)));
    if (mio !== turno) return;
    const tipo = p.imagen && !p.demo ? "captura" : "demo"; if (tipo !== reparto) { reparto = tipo; proyectos.arbol = REPARTO[tipo](); }
    proyectos.llenar("leeme", c.leeme); proyectos.titular("leeme", p.nombre + "/LEEME");
    if (c.codigo) { proyectos.llenar("codigo", c.codigo); proyectos.titular("codigo", p.archivo || p.nombre); }
    if (c.visual) { proyectos.llenar("visual", c.visual); proyectos.titular("visual", p.demo ? "simulación" : "captura"); }
    if (animar) await proyectos.abrirTodas(proyectos.todas, 110);
  }
  P.forEach((p, i) => {
    const b = nodo("button", { type: "button", textContent: p.nombre }); botones.push(b);
    b.addEventListener("click", () => elegir(i).then(() => { if (innerWidth < 900) proyectos.v.leeme.scrollIntoView(); }));
    b.addEventListener("keydown", e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + P.length) % P.length; botones[k].focus(); elegir(k); } });
    $("#lista").append(nodo("li", {}, b));
  });
  if (P.length) elegir(0, false);

  // Cada escritorio abre sus ventanas la primera vez que se ve.
  const mesas = new Map([inicio, proyectos, sobre].map(m => [m.el, m]));
  if (innerWidth < 900) mesas.forEach(m => m.reabrir());
  else { const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { ver.unobserve(e.target); mesas.get(e.target).reabrir(); } }), { threshold: .3 }); mesas.forEach((m, el) => ver.observe(el)); }

  const enlaces = $$(".barra nav a"), donde = () => {
    let k = 0; [...mesas.keys()].forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * .5) k = i; });
    enlaces.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  addEventListener("scroll", donde, { passive: true }); donde();

  // ── Contacto, reloj y viento ──
  const { correo, github } = window.PERFIL;
  if (correo) $("#enlaces").append(nodo("a", { href: "mailto:" + correo, textContent: correo }));
  if (github) $("#enlaces").append(nodo("a", { href: github, textContent: "Mi perfil de GitHub" }));
  const hora = () => { $("#reloj").textContent = new Date().toLocaleTimeString("es", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }); }; hora(); setInterval(hora, 5000);
  fetch("https://api.open-meteo.com/v1/forecast?latitude=36.13&longitude=-5.45&current=wind_speed_10m,wind_direction_10m")
    .then(r => r.ok ? r.json() : Promise.reject()).then(({ current: c }) => {
      const v = c.wind_speed_10m, d = c.wind_direction_10m; if (!Number.isFinite(v)) return; viento.v = Math.min(60, v);
      const de = d >= 45 && d < 135 ? "levante" : d >= 225 && d < 315 ? "poniente" : d >= 135 && d < 225 ? "sur" : "norte";
      $("#viento").textContent = `, viento de ${de} a ${Math.round(v)} km/h`;
    }).catch(() => { });

  // ── Lanzador ──
  const dlg = $("#lanzador"), q = $("#consulta"), lista = $("#resultados"); let vistos = [], sel = 0;
  const ir = id => $(id).scrollIntoView();
  const ACCIONES = [
    ...P.map((p, i) => ({ t: p.nombre, d: "Proyecto", x: p.hecho || "", f() { ir("#proyectos"); elegir(i); } })),
    { t: "Inicio", d: "Escritorio 1", f: () => ir("#inicio") }, { t: "Sobre mí", d: "Escritorio 3", x: "contacto", f: () => ir("#sobre-mi") },
    ...Object.entries(TEMAS).map(([k, t]) => ({ t: "Tema " + t, d: "Aspecto", f: () => ponerTema(k) })),
    { t: "Reabrir las ventanas", d: "Acción", f: () => mesas.forEach(m => { if (m.lista) m.reabrir(); }) },
    { t: "GitHub", d: "Enlace", f: () => { location.href = github; } },
  ];
  const plano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const marcar = () => { [...lista.children].forEach((l, i) => l.setAttribute("aria-selected", i === sel)); lista.children[sel]?.scrollIntoView({ block: "nearest" }); vistos.length ? q.setAttribute("aria-activedescendant", "r" + sel) : q.removeAttribute("aria-activedescendant"); };
  const buscar = () => {
    const s = plano(q.value.trim()); vistos = ACCIONES.filter(a => plano(a.t + " " + (a.x || "")).includes(s)); sel = 0;
    lista.replaceChildren(...vistos.map((a, i) => { const l = nodo("li", { id: "r" + i }, a.t, nodo("span", { textContent: a.d })); l.setAttribute("role", "option"); l.addEventListener("click", () => usar(i)); l.addEventListener("pointermove", () => { if (sel !== i) { sel = i; marcar(); } }); return l; }));
    if (!vistos.length) lista.append(nodo("li", { textContent: "Nada con ese nombre. Prueba con Rust, Python o ESP32." })); marcar();
  };
  const usar = i => { const a = vistos[i]; if (!a) return; dlg.close(); a.f(); };
  const abrir = () => { if (dlg.open) return; q.value = ""; dlg.showModal(); buscar(); q.focus(); };
  q.addEventListener("input", buscar);
  q.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); usar(sel); }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && vistos.length) { e.preventDefault(); sel = (sel + d + vistos.length) % vistos.length; marcar(); }
  });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  $("#b-buscar").addEventListener("click", abrir);
  addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return abrir(); }
    if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input,textarea")) return;
    if (e.key === "/") { e.preventDefault(); abrir(); } else if (e.key === "t") rotarTema();
    else if (["1", "2", "3"].includes(e.key)) [...mesas.keys()][e.key - 1].scrollIntoView();
  });
})();
