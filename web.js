{
  const $ = (s, en = document) => en.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)];
  const nodo = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const { APORTACIONES: datos, DESCRIPCIONES: que } = window;
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const agrupar = (lista, clave) => lista.reduce((m, x) => m.set(x[clave], [...(m.get(x[clave]) || []), x]), new Map());

  // ── Cuentakilómetros ──
  function contar(el, n) {
    const cifras = String(n), antes = $$(".rueda", el);
    if (el.dataset.n === cifras) return;
    el.dataset.n = cifras;
    if (antes.length !== cifras.length) {
      el.replaceChildren(...[...cifras].map((_, i) => {
        const cinta = nodo("span", {}, ...Array.from({ length: 10 }, (_, d) => nodo("b", { textContent: d })));
        cinta.style.cssText = `--d:0;--t:${1.3 + i * .35}s`;
        return nodo("span", { className: "rueda" }, cinta);
      }));
      el.classList.add("viva");
      el.offsetWidth; // sin esto el navegador se salta el giro desde cero
    }
    el.setAttribute("aria-label", cifras);
    $$(".rueda>span", el).forEach((c, i) => c.style.setProperty("--d", cifras[i]));
  }

  // ── Muro ──
  // La anchura de Martian Mono va de 75 a 112,5. Se mide cada nombre en tres puntos y se busca
  // la anchura con la que cada línea llena la página exactamente.
  const MIN = 75, MAX = 112.5, PUNTOS = [MIN, 100, MAX];
  const ancho = (m, s) => s <= 100 ? m[0] + (m[1] - m[0]) * (s - MIN) / (100 - MIN) : m[1] + (m[2] - m[1]) * (s - 100) / (MAX - 100);
  const suma = (ms, s) => ms.reduce((t, m) => t + ancho(m, s), 0);
  function ajustar(ms, hueco) {
    if (suma(ms, MIN) >= hueco) return MIN;
    if (suma(ms, MAX) <= hueco) return MAX;
    let a = MIN, b = MAX;
    for (let i = 0; i < 14; i++) { const s = (a + b) / 2; suma(ms, s) > hueco ? b = s : a = s; }
    return a;
  }

  class Muro {
    constructor(caja) {
      this.leyenda = $(".leyenda", caja); this.lista = $(".muro", caja);
      this.items = []; this.lineas = []; this.actual = -1; this.dentro = false; this.visible = false; this.parado = quieto;
      if (!quieto) {
        const b = nodo("button", { type: "button", className: "pausa", textContent: "Pausar el recorrido" });
        b.addEventListener("click", () => { this.parado = !this.parado; b.textContent = this.parado ? "Seguir el recorrido" : "Pausar el recorrido"; });
        caja.append(b); this.boton = b;
      }
      // Si el muro se mueve bajo un ratón quieto, no cuenta
      let raton = "";
      this.lista.addEventListener("pointermove", e => {
        const a = e.target.closest("a"), donde = `${e.screenX},${e.screenY}`; if (e.pointerType !== "mouse" || donde === raton) return; raton = donde;
        if (a) { this.dentro = true; if (+a.dataset.i !== this.actual) this.mirar(+a.dataset.i); }
      });
      this.lista.addEventListener("pointerleave", () => { this.dentro = false; });
      this.lista.addEventListener("focusin", e => { this.dentro = true; this.mirar(+e.target.dataset.i); });
      this.lista.addEventListener("focusout", () => { this.dentro = false; });
      this.ojo = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }); this.ojo.observe(this.lista);
      let w = 0; this.talla = new ResizeObserver(() => { const n = this.lista.clientWidth; if (n !== w) { w = n; this.componer(); } }); this.talla.observe(this.lista);
      setInterval(() => { if (this.visible && !this.dentro && !this.parado && !document.hidden) this.mirar((this.actual + 1) % this.items.length); }, 3200);
    }
    poner(items) {
      const seguia = this.items[this.actual]?.clave;
      this.items = items.map((it, i) => ({ ...it, a: Object.assign(nodo("a", { href: it.href, textContent: it.nombre })) }));
      this.items.forEach((it, i) => { it.a.dataset.i = i; it.a.title = ""; it.a.setAttribute("aria-label", it.etiqueta); });
      this.actual = -1; this.componer();
      this.mirar(Math.max(0, this.items.findIndex(it => it.clave === seguia)));
    }
    componer() {
      const W = this.lista.clientWidth; if (!W || !this.items.length) return;
      this.lista.style.setProperty("--f", 1);
      const cuerpo = parseFloat(getComputedStyle(this.lista).fontSize);
      const med = nodo("div", { className: "medidor" }); this.lista.append(med);
      const tiras = this.items.map(it => PUNTOS.map(p => { const s = nodo("span", { textContent: it.nombre }); s.style.fontStretch = p + "%"; med.append(s, " "); return s; }));
      this.items.forEach((it, i) => { it.m = tiras[i].map(s => s.getBoundingClientRect().width); });
      med.remove();
      // Reparto en líneas: entre varios cuerpos de letra parecidos y todas las particiones,
      // la combinación que menos huecos deja y menos fuerza la anchura.
      const its = this.items, N = its.length; let mejor;
      for (let f = .82; f <= 1.14; f += .02) {
        const ancha = W / f, hueco1 = cuerpo * .42, coste = Array(N + 1).fill(Infinity), corte = Array(N + 1).fill(0); coste[0] = 0;
        for (let j = 1; j <= N; j++) for (let i = j - 1; i >= 0; i--) {
          const l = its.slice(i, j).map(it => it.m), hueco = ancha - hueco1 * (l.length - 1);
          if (suma(l, MIN) > hueco && l.length > 1) break;
          const s = ajustar(l, hueco), vacio = Math.max(0, hueco - suma(l, MAX)) / ancha;
          const c = coste[i] + ((s - 86) / 18) ** 2 + vacio * 60; if (c < coste[j]) { coste[j] = c; corte[j] = i; }
        }
        const total = coste[N] + ((f - 1) * 8) ** 2; if (!mejor || total < mejor.total) mejor = { total, f, corte };
      }
      const { f, corte } = mejor, aire = cuerpo * f * .42, lineas = [];
      this.lista.style.setProperty("--f", f); its.forEach(it => { it.m = it.m.map(x => x * f); });
      for (let j = N; j > 0; j = corte[j]) lineas.unshift(its.slice(corte[j], j));
      this.aire = aire; this.W = W; this.lineas = lineas;
      this.lista.replaceChildren(...this.lineas.map(l => { const li = nodo("li", {}, nodo("ul", {}, ...l.map(it => nodo("li", {}, it.a)))); return li; }));
      if (!this.estrenado && !quieto) {
        // La primera vez las líneas entran estrechas y se abren una tras otra
        this.items.forEach(it => it.a.style.setProperty("--s", MIN + "%"));
        this.lineas.forEach((l, i) => l.forEach(it => { it.a.style.transitionDelay = i * 55 + "ms"; }));
        this.lista.offsetWidth; setTimeout(() => this.items.forEach(it => { it.a.style.transitionDelay = ""; }), this.lineas.length * 55 + 600);
      }
      this.estrenado = true;
      this.lineas.forEach(l => this.repartir(l));
      if (this.actual >= 0) this.repartir(this.lineaDe(this.actual), this.items[this.actual]);
    }
    lineaDe(i) { return this.lineas.find(l => l.includes(this.items[i])); }
    repartir(linea, protagonista) {
      if (!linea) return;
      const hueco = this.W - this.aire * (linea.length - 1) - 1;
      const otros = linea.filter(it => it !== protagonista), ms = otros.map(it => it.m);
      if (!protagonista) { const s = ajustar(ms, hueco); otros.forEach(it => it.a.style.setProperty("--s", s + "%")); return; }
      const suyo = ajustar([protagonista.m], hueco - suma(ms, MIN)), s = ajustar(ms, hueco - ancho(protagonista.m, suyo));
      protagonista.a.style.setProperty("--s", suyo + "%"); otros.forEach(it => it.a.style.setProperty("--s", s + "%"));
    }
    mirar(i) {
      if (i === this.actual || !this.items[i]) return;
      const it = this.items[i];
      if (this.actual >= 0) { this.items[this.actual].a.classList.remove("vista"); this.repartir(this.lineaDe(this.actual)); }
      this.actual = i; it.a.classList.add("vista"); this.repartir(this.lineaDe(i), it);
      this.leyenda.replaceChildren(...it.cuenta());
    }
  }

  const ajenos = new Muro($("#vitrina-ajenos")), gente = new Muro($("#vitrina-gente"));
  const PROYECTO = { calco: "Calco", launch: "Launch", qtask: "qtask", "claude-duo": "Claude Duo" };
  let invitada = "";
  function pintar() {
    const repos = agrupar(datos.prs, 0), personas = agrupar(datos.gente, 2), orden = Object.keys(que);
    const puesto = r => { const i = orden.indexOf(r); return i < 0 ? orden.length : i; };
    ajenos.poner([...repos].sort((a, b) => puesto(a[0]) - puesto(b[0])).map(([repo, prs]) => {
      const nombre = repo.split("/")[1], n = plural(prs.length, "PR", "PR");
      let turno = 0;
      return {
        clave: repo, nombre, etiqueta: `${nombre}${que[repo] ? ", " + que[repo] : ""}: ${n}`,
        href: `https://github.com/${repo}/pulls?q=is%3Apr+is%3Amerged+author%3Aleofdezzz`,
        // Como una línea de git log, con lo que hace el proyecto en un comentario
        cuenta: () => { const [, num, titulo] = prs[turno++ % prs.length]; return [nodo("b", { textContent: `${nombre}#${num}` }), " ", nodo("span", { lang: "en", textContent: titulo }), nodo("i", { textContent: que[repo] ? `  # ${que[repo]}` : "" })]; },
      };
    }));
    const fijas = [...personas].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([login, prs]) => {
      const donde = new Intl.ListFormat("es").format([...agrupar(prs, 0)].map(([p, l]) => `${l.length} en ${PROYECTO[p] || p}`));
      return { clave: login, nombre: login, etiqueta: `${login}, PR fusionadas: ${donde}`, href: `https://github.com/${login}`, cuenta: () => [nodo("b", { textContent: login }), nodo("i", { textContent: `  # PR fusionadas: ${donde}` })] };
    });
    if (invitada && !fijas.some(p => p.clave.toLowerCase() === invitada.toLowerCase())) fijas.push({ clave: invitada, nombre: invitada, etiqueta: `${invitada}, de prueba`, href: "https://github.com/leofdezzz/calco/labels/good%20first%20issue", cuenta: () => [nodo("b", { textContent: invitada }), nodo("i", { textContent: "  # falta tu primera PR" })] });
    gente.poner(fijas);
    contar($("#n-prs"), datos.prs.length); contar($("#n-gente"), personas.size); $("#n-repos").textContent = repos.size;
  }

  $("#invitar").addEventListener("submit", e => {
    e.preventDefault();
    const u = $("#usuario").value.trim().replace(/^@/, ""), nota = $("#invitar .nota");
    if (!/^[a-z\d](?:-?[a-z\d])*$/i.test(u)) { nota.textContent = "Un usuario de GitHub solo lleva letras, números y guiones."; return; }
    invitada = u; pintar(); gente.mirar(gente.items.findIndex(it => it.clave.toLowerCase() === u.toLowerCase()));
    gente.parado = true; if (gente.boton) gente.boton.textContent = "Seguir el recorrido";
    const ya = datos.gente.some(x => x[2].toLowerCase() === u.toLowerCase());
    nota.textContent = ya ? "Ya estabas. ¡Gracias!" : "Solo lo ves tú. Para quedarte, pulsa tu nombre y elige una tarea.";
  });
  // Al pasar por encima, el cuentakilómetros vuelve a girar
  $$(".cifra").forEach(el => el.addEventListener("pointerenter", e => {
    if (quieto || e.pointerType !== "mouse" || el.dataset.gira) return; el.dataset.gira = 1;
    const ruedas = $$(".rueda>span", el), n = el.dataset.n;
    ruedas.forEach(c => { c.style.transition = "none"; c.style.setProperty("--d", 0); }); el.offsetWidth;
    ruedas.forEach((c, i) => { c.style.transition = ""; c.style.setProperty("--d", n[i]); });
    setTimeout(() => delete el.dataset.gira, 2200);
  }));

  // Lo fusionado después de generar aportaciones.js se pide a GitHub. Si falla, valen los datos guardados.
  async function ponerseAlDia() {
    const desde = new Date(Date.parse(datos.hasta) - 36e5).toISOString().slice(0, 19) + "Z";
    const pedir = async q => {
      const r = await fetch(`https://api.github.com/search/issues?per_page=100&q=${encodeURIComponent(`is:pr is:merged merged:>=${desde} ${q}`)}`);
      if (!r.ok) throw new Error(r.status);
      return (await r.json()).items;
    };
    const repo = it => it.repository_url.split("/repos/")[1];
    const [mias, suyas] = await Promise.all([
      pedir("author:leofdezzz -user:leofdezzz"),
      pedir("-author:leofdezzz " + Object.keys(PROYECTO).map(p => "repo:leofdezzz/" + p).join(" ")),
    ]);
    const sumar = (lista, nuevas) => { const ya = new Set(lista.map(x => x[0] + x[1])); const f = nuevas.filter(x => !ya.has(x[0] + x[1])); lista.push(...f); return f.length; };
    const n = sumar(datos.prs, mias.map(it => [repo(it), it.number, it.title]))
      + sumar(datos.gente, suyas.filter(it => it.user.type === "User").map(it => [repo(it).split("/")[1], it.number, it.user.login]));
    if (n) pintar();
  }
  Promise.all([document.fonts.load("500 40px Martian"), document.fonts.load("400 16px Archivo")]).catch(() => {}).then(() => { pintar(); ponerseAlDia().catch(() => {}); });

  // ── Código: resaltado mínimo ──
  const CLAVES = new Set("fn let pub use match if else for while loop return const export async await function new null true false Some None Ok Err".split(" "));
  const PARTES = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*")|\b(\d[\d_.]*)\b|([A-Za-z_]\w*)/g;
  $$(".codigo pre").forEach(pre => {
    const texto = pre.textContent, trozos = []; let i = 0;
    if (pre.dataset.lenguaje === "diff") {
      pre.replaceChildren(...texto.split("\n").map(l => nodo("span", { className: { "+": "mas", "-": "menos", "@": "hunk" }[l[0]] || "igual", textContent: l || " " })));
      return;
    }
    for (const m of texto.matchAll(PARTES)) {
      const clase = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : CLAVES.has(m[4]) ? "k" : ""; if (!clase) continue;
      trozos.push(texto.slice(i, m.index), nodo("span", { className: clase, textContent: m[0] })); i = m.index + m[0].length;
    }
    pre.replaceChildren(...trozos, texto.slice(i));
  });

  // ── Vídeos: solo se reproducen a la vista ──
  $$("video").forEach(v => {
    const caja = nodo("div", { className: "toma" }); v.replaceWith(caja);
    const b = nodo("button", { type: "button", className: "pausa" }); let querer = !quieto;
    const rotular = () => { b.textContent = querer ? "Pausar el vídeo" : "Reproducir el vídeo"; };
    const mover = si => { si ? v.play().catch(() => { querer = false; rotular(); }) : v.pause(); };
    b.addEventListener("click", () => { querer = !querer; rotular(); mover(querer); });
    caja.append(v, b); rotular();
    v.ojo = new IntersectionObserver(es => mover(es[0].isIntersecting && querer), { threshold: .2 }); v.ojo.observe(v);
  });
}
