/* Gestor de ventanas en mosaico. Un árbol de divisiones reparte el espacio:
   { d: "h" | "v", r: proporción, a: nodo, b: nodo }, y cada hoja es el data-id de una ventana. */
(() => {
  const HUECO = 12, ancho = matchMedia("(min-width:900px)"), quieto = matchMedia("(prefers-reduced-motion:reduce)");
  const CURVA = "cubic-bezier(.05,.9,.1,1.05)", espera = ms => new Promise(r => setTimeout(r, ms));
  const ICONO = { ampliar: "M1 1h10v10H1z", cerrar: "M1 1l10 10M11 1L1 11" };

  class Escritorio {
    constructor(el, arbol) {
      this.el = el; this.arbol = arbol; this.abiertas = new Set(); this.grande = null; this.v = {}; this.sep = [];
      for (const v of el.querySelectorAll(".ventana")) { this.v[v.dataset.id] = v; v.hidden = true; this.vestir(v); }
      this.vacio = Object.assign(document.createElement("button"), { type: "button", className: "vacio", textContent: "Reabrir las ventanas" });
      this.vacio.addEventListener("click", () => this.reabrir()); el.append(this.vacio);
      this.todas = Object.keys(this.v);
      const directo = () => { el.classList.add("directo"); this.pintar(); el.offsetWidth; el.classList.remove("directo"); };
      this.ro = new ResizeObserver(() => { const k = el.clientWidth + "x" + el.clientHeight; if (k !== this.k) { this.k = k; if (ancho.matches) directo(); } }); this.ro.observe(el);
      ancho.addEventListener("change", directo);
    }

    vestir(v) {
      const barra = document.createElement("div"), t = document.createElement("span"), dentro = document.createElement("div");
      barra.className = "titulo"; t.textContent = v.dataset.titulo; dentro.className = "dentro"; dentro.append(...v.childNodes);
      barra.append(t);
      for (const [n, fn] of [["ampliar", () => this.ampliar(v.dataset.id)], ["cerrar", () => this.cerrar(v.dataset.id)]]) {
        const b = document.createElement("button"); b.type = "button"; b.dataset.accion = n;
        b.setAttribute("aria-label", (n === "ampliar" ? "Ampliar " : "Cerrar ") + v.dataset.titulo);
        b.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${ICONO[n]}"/></svg>`; b.addEventListener("click", fn); barra.append(b);
      }
      v.append(barra, dentro);
      const activar = () => { document.querySelectorAll(".ventana.activa").forEach(x => x.classList.remove("activa")); v.classList.add("activa"); };
      v.addEventListener("pointerenter", activar); v.addEventListener("focusin", activar);
      barra.addEventListener("dblclick", e => { if (!e.target.closest("button")) this.ampliar(v.dataset.id); });
      barra.addEventListener("pointerdown", e => this.arrastrar(e, v, barra));
    }
    titular(id, texto) { this.v[id].dataset.titulo = texto; this.v[id].querySelector(".titulo span").textContent = texto; }
    llenar(id, ...nodos) { const d = this.v[id].querySelector(".dentro"); d.replaceChildren(...nodos); d.scrollTop = 0; }

    // Reparte el rectángulo entre las ventanas abiertas; una rama vacía cede su sitio.
    repartir(n, r, rects, seps) {
      if (!n || !n.a && typeof n !== "string") return;
      if (typeof n === "string") { rects[n] = r; return; }
      const hay = m => typeof m === "string" ? this.abiertas.has(m) : hay(m.a) || hay(m.b), A = hay(n.a), B = hay(n.b);
      if (!A || !B) { if (A) this.repartir(n.a, r, rects, seps); else if (B) this.repartir(n.b, r, rects, seps); return; }
      const h = n.d === "h", total = (h ? r.w : r.h) - HUECO, uno = Math.round(total * n.r);
      const ra = h ? { ...r, w: uno } : { ...r, h: uno };
      const rb = h ? { ...r, x: r.x + uno + HUECO, w: total - uno } : { ...r, y: r.y + uno + HUECO, h: total - uno };
      seps.push({ n, h, r, x: h ? r.x + uno : r.x, y: h ? r.y : r.y + uno, w: h ? HUECO : r.w, a: h ? r.h : HUECO });
      this.repartir(n.a, ra, rects, seps); this.repartir(n.b, rb, rects, seps);
    }
    pintar() {
      const W = this.el.clientWidth, H = this.el.clientHeight, rects = {}, seps = [], todo = { x: HUECO, y: HUECO, w: W - HUECO * 2, h: H - HUECO * 2 };
      this.repartir(this.arbol, todo, rects, seps);
      for (const [id, v] of Object.entries(this.v)) {
        const r = this.grande === id ? todo : rects[id]; v.classList.toggle("grande", this.grande === id);
        if (!ancho.matches) { v.style.cssText = ""; continue; }
        if (r) { v.style.left = r.x + "px"; v.style.top = r.y + "px"; v.style.width = r.w + "px"; v.style.height = r.h + "px"; }
      }
      this.separar(ancho.matches && !this.grande ? seps : []);
      this.vacio.classList.toggle("ver", !!this.lista && !this.abiertas.size);
    }
    separar(datos) {
      while (this.sep.length < datos.length) {
        const s = document.createElement("div"); s.className = "separador"; s.tabIndex = 0; s.setAttribute("role", "separator"); s.setAttribute("aria-label", "Repartir el espacio");
        const pon = r => { s.dato.n.r = Math.min(.82, Math.max(.18, r)); this.pintar(); };
        s.addEventListener("pointerdown", e => {
          e.preventDefault(); s.setPointerCapture(e.pointerId); this.el.classList.add("directo"); const caja = this.el.getBoundingClientRect(), d = s.dato;
          const mover = m => { s.dato = this.sepDe(d.n) || s.dato; pon(d.h ? (m.clientX - caja.left - d.r.x) / d.r.w : (m.clientY - caja.top - d.r.y) / d.r.h); };
          s.addEventListener("pointermove", mover);
          s.addEventListener("lostpointercapture", () => { s.removeEventListener("pointermove", mover); this.el.classList.remove("directo"); }, { once: true });
        });
        s.addEventListener("keydown", e => {
          const k = { ArrowLeft: -.03, ArrowUp: -.03, ArrowRight: .03, ArrowDown: .03 }[e.key]; if (k) { e.preventDefault(); pon(s.dato.n.r + k); }
        });
        this.sep.push(s); this.el.append(s);
      }
      this.sep.forEach((s, i) => {
        const d = datos[i]; s.hidden = !d; s.style.display = d ? "" : "none"; if (!d) return; s.dato = d;
        s.setAttribute("aria-orientation", d.h ? "vertical" : "horizontal"); s.setAttribute("aria-valuenow", Math.round(d.n.r * 100));
        s.style.left = d.x + "px"; s.style.top = d.y + "px"; s.style.width = d.w + "px"; s.style.height = d.a + "px";
      });
    }
    sepDe(n) { return this.sep.map(s => s.dato).find(d => d && d.n === n); }

    abrir(id) {
      const v = this.v[id]; if (this.abiertas.has(id)) return;
      this.abiertas.add(id); v.style.transition = "none"; v.hidden = false; this.pintar(); v.offsetWidth; v.style.transition = "";
      if (!quieto.matches) v.animate([{ transform: "scale(.72)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: CURVA });
    }
    cerrar(id, foco = true) {
      const v = this.v[id]; if (!this.abiertas.has(id)) return Promise.resolve();
      this.abiertas.delete(id); if (this.grande === id) this.grande = null;
      const fin = () => { if (!this.abiertas.has(id)) v.hidden = true; if (foco && !this.abiertas.size) this.vacio.focus({ preventScroll: true }); };
      this.pintar();
      if (quieto.matches) { fin(); return Promise.resolve(); }
      return v.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.8)", opacity: 0 }], { duration: 170, easing: "ease-in", fill: "none" }).finished.then(fin, fin);
    }
    async abrirTodas(ids, ritmo = 210) {
      const mio = this.turno = (this.turno || 0) + 1; // si empieza otra secuencia, esta se detiene
      for (const id of ids) { if (mio !== this.turno) return; this.abrir(id); if (ancho.matches && !quieto.matches) await espera(ritmo); }
      this.lista = true;
    }
    reabrir() { return this.abrirTodas(this.todas); }
    ampliar(id) { this.grande = this.grande === id ? null : id; this.v[id].querySelector("[data-accion=ampliar]").setAttribute("aria-label", (this.grande ? "Restaurar " : "Ampliar ") + this.v[id].dataset.titulo); this.pintar(); }

    arrastrar(e, v, barra) {
      if (!ancho.matches || e.button || e.target.closest("button") || this.grande) return;
      const x0 = e.clientX, y0 = e.clientY; let destino = null, movido = false; barra.setPointerCapture(e.pointerId);
      const mover = m => {
        const dx = m.clientX - x0, dy = m.clientY - y0; if (!movido && Math.hypot(dx, dy) < 6) return;
        movido = true; v.classList.add("lleva"); v.style.transform = `translate(${dx}px,${dy}px)`;
        const c = document.elementsFromPoint(m.clientX, m.clientY).map(n => n.closest(".ventana")).find(n => n && n !== v && this.el.contains(n)) || null;
        if (c !== destino) { destino?.classList.remove("destino"); c?.classList.add("destino"); destino = c; }
      };
      barra.addEventListener("pointermove", mover);
      barra.addEventListener("lostpointercapture", () => {
        barra.removeEventListener("pointermove", mover); destino?.classList.remove("destino"); if (!movido) return;
        const desde = v.style.transform; v.classList.remove("lleva"); v.style.transform = "";
        if (destino) { const a = v.dataset.id, b = destino.dataset.id; const cambia = n => { for (const k of ["a", "b"]) typeof n[k] === "string" ? n[k] = n[k] === a ? b : n[k] === b ? a : n[k] : cambia(n[k]); }; cambia(this.arbol); this.pintar(); }
        if (!quieto.matches) v.animate([{ transform: desde }, { transform: "none" }], { duration: 400, easing: CURVA });
      }, { once: true });
    }
  }
  window.Escritorio = Escritorio;
})();
