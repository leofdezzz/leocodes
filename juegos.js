// Lo que se puede tocar de cada proyecto.
{
  const $ = (s, en = document) => en.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)];
  const nodo = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos); return n; };
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches, espera = ms => new Promise(r => setTimeout(r, quieto ? 0 : ms));

  // ── Calco: la canción y la guitarra suenan a la vez y se cruzan sus volúmenes ──
  let audio, sonando = "", empezo = 0, cargando;
  const ONDAS = {
    song: "1QHCICASRGNJRQHKEKSLRKGGRECPCESPIOHQRFMJBSNPNHBUHDNDCSQIPGPSGKHFRPNMGJTIEKCEQQJJFBREIIGTOOIDDSDBODCXPMMCCSFHLFWPRMJIQKDOEEVPKJHDTDKKFTQRHEDSIENCDUPMMFBUEGKEWQTMJJWKGLFISPMMGFUEGMBTQPLHDSKDJABRPHF40000",
    guitar: "0AKLLKJJMJIKMFSXOQRJPNGIKKKHLEAIJ@HFHHHKRCHKIKKGJLHSMMLHNPMJMKLQUQKOJRUJOILMKEQJJOJJMIKQGFLJKMMKHHIKKKLIJFPWHFQJMGHONJQNFNCEKLTNIIHIJJJHKDCHJLJQHNPHIIHMOPELMUXOPOLQLKIMEALGHGEKOFKAIFHHJIKFDGFABC<10000",
  };
  const pistas = $("#pistas"), botones = $$("button", pistas), aviso = $("#aviso-audio");
  const trazo = (clase, d) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("class", clase); p.setAttribute("d", d); return p; };
  botones.forEach(b => $("svg", b).append(
    trazo("onda", [...ONDAS[b.dataset.pista]].map((c, i) => { const h = Math.max(1, (c.charCodeAt(0) - 48) * 2); return `M${i * 4 + 2} ${80 - h}V${80 + h}`; }).join("")),
    trazo("cabezal", "M0 -6V166")));

  // Las cinco bandas de Calco: src/dsp/eq.ts
  const EQ = [
    { nombre: "Graves", type: "lowshelf", frequency: 120, Q: 1 },
    { nombre: "Medios bajos", type: "peaking", frequency: 350, Q: .8 },
    { nombre: "Medios", type: "peaking", frequency: 900, Q: .8 },
    { nombre: "Agudos", type: "peaking", frequency: 2400, Q: .8 },
    { nombre: "Presencia", type: "highshelf", frequency: 4500, Q: 1 },
  ];
  const DB = 12, valores = EQ.map(() => 0);
  const crearFiltros = ctx => EQ.map(({ type, frequency, Q }, i) => new BiquadFilterNode(ctx, { type, frequency, Q, gain: valores[i] }));
  // Filtros mudos, solo para dibujar la curva antes de que suene nada
  const medida = crearFiltros(new OfflineAudioContext(1, 1, 44100));

  // ── Espectro: las 21 bandas con las que Calco compara, y la curva de los mandos ──
  const lienzo = $("#espectro"), pincel = lienzo.getContext("2d"), BANDAS = Array.from({ length: 21 }, (_, i) => 80 * 2 ** (i / 3));
  const frec = Float32Array.from({ length: 120 }, (_, i) => 70 * 2 ** (i / 119 * 7.1)), amplitud = new Float32Array(120), fase = new Float32Array(120);
  let datosFft;
  function pintarEspectro() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, d = Math.min(2, devicePixelRatio); if (!w) return;
    if (lienzo.width !== Math.round(w * d)) { lienzo.width = Math.round(w * d); lienzo.height = Math.round(h * d); }
    pincel.setTransform(d, 0, 0, d, 0, 0); pincel.clearRect(0, 0, w, h);
    const x = f => Math.log2(f / 70) / 7.1 * w, estilo = getComputedStyle(lienzo); let golpe = 0;
    pincel.fillStyle = estilo.color;
    const vivo = sonando && audio;
    if (vivo) { datosFft ||= new Uint8Array(audio.oido.frequencyBinCount); audio.oido.getByteFrequencyData(datosFft); }
    BANDAS.forEach((f, i) => {
      let v = 0;
      if (vivo) { const paso = audio.ctx.sampleRate / audio.oido.fftSize, a = Math.floor(f / 1.122 / paso), b = Math.max(a + 1, Math.ceil(f * 1.122 / paso)); for (let k = a; k < b; k++) v = Math.max(v, datosFft[k] / 255); }
      if (i < 6) golpe = Math.max(golpe, v);
      const alto = Math.max(3, v ** 1.6 * h * .96); pincel.fillRect(x(f / 1.1), h - alto, x(f * 1.1) - x(f / 1.1), alto);
    });
    const total = new Float32Array(120);
    medida.forEach(m => { m.getFrequencyResponse(frec, amplitud, fase); amplitud.forEach((a, i) => { total[i] += 20 * Math.log10(a); }); });
    pincel.beginPath(); total.forEach((db, i) => { const y = h * .5 - db / (DB * 1.5) * h * .46; i ? pincel.lineTo(x(frec[i]), y) : pincel.moveTo(x(frec[i]), y); });
    pincel.strokeStyle = estilo.getPropertyValue("--acento"); pincel.lineWidth = 4; pincel.lineJoin = "round"; pincel.stroke();
    $(".equipo").style.setProperty("--golpe", vivo && !quieto ? Math.max(0, golpe - .45) * 2 : 0);
  }
  new ResizeObserver(pintarEspectro).observe(lienzo);

  // ── Mandos ──
  EQ.forEach((banda, i) => {
    const m = nodo("div", { className: "mando", tabIndex: 0 }), salida = nodo("output"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("aria-hidden", "true");
    const marcas = Array.from({ length: 11 }, (_, k) => { const a = (k * 27 - 135) * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a); return `M${50 + s * 43} ${50 + c * 43}L${50 + s * 49} ${50 + c * 49}`; }).join("");
    svg.innerHTML = `<path d="${marcas}"/><circle class="tapa" cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="25"/><path class="aguja" d="M50 32V10"/>`;
    m.append(svg, banda.nombre, salida);
    Object.entries({ role: "slider", "aria-label": banda.nombre, "aria-valuemin": -DB, "aria-valuemax": DB }).forEach(([a, v]) => m.setAttribute(a, v));
    const poner = v => {
      v = Math.max(-DB, Math.min(DB, Math.round(v * 2) / 2)); valores[i] = v; medida[i].gain.value = v;
      if (audio) audio.filtros[i].gain.setTargetAtTime(v, audio.ctx.currentTime, .02);
      const t = `${v > 0 ? "+" : ""}${v.toLocaleString("es", { minimumFractionDigits: 1 })} dB`;
      m.style.setProperty("--v", v); m.setAttribute("aria-valuenow", v); m.setAttribute("aria-valuetext", t); salida.textContent = t; pintarEspectro();
    };
    m.addEventListener("pointerdown", e => {
      const y0 = e.clientY, x0 = e.clientX, v0 = valores[i]; m.setPointerCapture(e.pointerId);
      const mover = p => poner(v0 + (y0 - p.clientY + p.clientX - x0) * DB / 90);
      m.addEventListener("pointermove", mover); m.addEventListener("lostpointercapture", () => m.removeEventListener("pointermove", mover), { once: true });
    });
    m.addEventListener("dblclick", () => poner(0));
    m.addEventListener("keydown", e => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key];
      if (d) { e.preventDefault(); poner(valores[i] + d); } else if (["Delete", "Backspace", "Home"].includes(e.key)) { e.preventDefault(); poner(0); }
    });
    $("#mandos").append(m); poner(0);
  });

  const cargar = () => cargando ||= (async () => {
    const ctx = new AudioContext(), pistasAudio = {}, entradaEq = ctx.createGain(), oido = ctx.createAnalyser(), tope = ctx.createDynamicsCompressor();
    entradaEq.gain.value = .8; oido.fftSize = 4096; oido.smoothingTimeConstant = .72;
    const filtros = crearFiltros(ctx);
    [entradaEq, ...filtros, tope, oido, ctx.destination].reduce((a, b) => (a.connect(b), b));
    await Promise.all(Object.keys(ONDAS).map(async k => {
      const r = await fetch(`audio/${k}.mp3`); if (!r.ok) throw new Error(r.status);
      const buffer = await ctx.decodeAudioData(await r.arrayBuffer()), volumen = ctx.createGain();
      volumen.gain.value = 0; volumen.connect(entradaEq); pistasAudio[k] = { buffer, volumen };
    }));
    return { ctx, pistas: pistasAudio, filtros, oido };
  })().catch(e => { cargando = null; throw e; });
  const parar = () => { if (audio) Object.values(audio.pistas).forEach(p => { p.fuente?.stop(); p.fuente = null; }); sonando = ""; rotular(); pintarEspectro(); };
  const rotular = () => {
    pistas.classList.toggle("sonando", !!sonando);
    botones.forEach(b => { const si = b.dataset.pista === sonando, cosa = b.dataset.pista === "song" ? "la canción" : "solo la guitarra"; b.setAttribute("aria-pressed", si); $("span", b).textContent = si ? "Parar" : "Escuchar " + cosa; });
  };
  const avanzar = () => {
    if (!sonando) return;
    const largo = audio.pistas.song.buffer.duration, x = Math.min(1, (audio.ctx.currentTime - empezo) / largo) * 800;
    $$(".cabezal", pistas).forEach(c => c.setAttribute("transform", `translate(${x})`));
    pintarEspectro();
    requestAnimationFrame(avanzar);
  };
  botones.forEach(b => b.addEventListener("click", async () => {
    const k = b.dataset.pista; if (sonando === k) return parar();
    try {
      aviso.textContent = audio ? "" : "Cargando el audio"; audio = await cargar(); aviso.textContent = ""; await audio.ctx.resume();
      const { ctx } = audio, nuevo = !sonando; sonando = k;
      if (nuevo) {
        empezo = ctx.currentTime + .05;
        Object.values(audio.pistas).forEach(p => { p.fuente = ctx.createBufferSource(); p.fuente.buffer = p.buffer; p.fuente.connect(p.volumen); p.fuente.start(empezo); });
        const f = audio.pistas.song.fuente; f.onended = () => { if (audio.pistas.song.fuente === f) parar(); };
        requestAnimationFrame(avanzar);
      }
      Object.entries(audio.pistas).forEach(([q, p]) => p.volumen.gain.setTargetAtTime(q === k ? 1 : 0, ctx.currentTime, .04));
      rotular();
    } catch { aviso.textContent = "No se ha podido cargar el audio. Prueba otra vez."; }
  }));

  // ── Launch: la búsqueda binaria de blame.mjs sobre el historial de examples/blame ──
  {
    const COMMITS = ["Turn a CSV into a ridgeline chart, and film it", "Say what the numbers are", "Make the title larger", "Label every fourth hour", "Soften the grid colour", "Give the tooltip more room", "Compare peaks instead of every hour, it is faster", "Remove correlation, nothing uses it", "Round the tooltip corners", "Draw a little faster", "Thicker line on hover", "Explain the odd row", "Pad the table", "Point at the table"];
    async function narrow(lo, hi, was, ask) {
      const skipped = new Set();
      for (;;) {
        const open = [];
        for (let i = lo + 1; i < hi; i++) if (!skipped.has(i)) open.push(i);
        if (!open.length) return { lo, hi };
        const mid = open[open.length >> 1], v = await ask(mid, lo, hi);
        if (v === null) skipped.add(mid); else if (v === was) lo = mid; else hi = mid;
      }
    }
    const caja = $("#biseccion"), fila = $(".commits", caja), texto = $(".veredicto", caja); let turno = 0;
    const botones = COMMITS.map((c, i) => { const b = nodo("button", { type: "button", title: c }, nodo("i"), String(i + 1)); b.setAttribute("aria-label", `Commit ${i + 1}: ${c}`); b.addEventListener("click", () => buscar(i)); return b; });
    fila.append(...botones);
    async function buscar(culpable) {
      const mio = ++turno; let vistas = 0;
      botones.forEach(b => { b.className = ""; $("i", b).textContent = ""; });
      const probar = async i => {
        vistas++; botones[i].classList.add("mira"); texto.replaceChildren(`Probando la versión ${i + 1}: `, nodo("span", { lang: "en", textContent: COMMITS[i] }));
        await espera(620); if (mio !== turno) throw mio;
        const cierto = i < culpable; botones[i].classList.remove("mira"); botones[i].classList.add(cierto ? "bien" : "mal"); $("i", botones[i]).textContent = cierto ? "sí" : "no"; await espera(260); if (mio !== turno) throw mio; return cierto;
      };
      try {
        if (!culpable) { await probar(0); texto.replaceChildren("Si la frase es falsa desde el primer commit, nunca fue verdad: no hay culpable que buscar."); return; }
        await probar(0); await probar(COMMITS.length - 1);
        const { hi } = await narrow(0, COMMITS.length - 1, true, async (i, lo, alto) => { botones.forEach((b, k) => b.classList.toggle("fuera", k < lo || k > alto)); return probar(i); });
        botones.forEach((b, k) => b.classList.toggle("fuera", k !== hi)); botones[hi].classList.add("culpable");
        texto.replaceChildren(nodo("b", { textContent: `Culpable: ${hi + 1}, ` }), nodo("span", { lang: "en", textContent: COMMITS[hi] }), nodo("br"), `Ha bastado con probar ${vistas} de ${COMMITS.length} versiones.`);
      } catch (e) { if (e !== mio) throw e; }
    }
    const ojo = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { ojo.disconnect(); if (!turno) buscar(6); } }, { threshold: .6 }); ojo.observe(fila);
  }

  // ── qtask: versión reducida de src/quick.rs ──
  {
    const pliega = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const DIAS = { lunes: 1, lun: 1, monday: 1, mon: 1, martes: 2, tuesday: 2, tue: 2, miercoles: 3, mie: 3, wednesday: 3, wed: 3, jueves: 4, jue: 4, thursday: 4, thu: 4, viernes: 5, vie: 5, friday: 5, fri: 5, sabado: 6, sab: 6, saturday: 6, sat: 6, domingo: 0, sunday: 0, sun: 0 };
    const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    const mas = (h, n) => new Date(h.getFullYear(), h.getMonth(), h.getDate() + n);
    const proxima = (dia, mes, h) => { for (let a = h.getFullYear(); a <= h.getFullYear() + 8; a++) { const f = new Date(a, mes, dia); if (f.getMonth() === mes && f.getDate() === dia && f >= mas(h, 0)) return f; } return null; };
    // Cada regla recibe palabras plegadas y devuelve lo que ha entendido, o null
    function expresion(p, hoy) {
      const t = p.join(" "); let m;
      if (/^(hoy|today)$/.test(t)) return { fecha: mas(hoy, 0) };
      if (/^(manana|tomorrow)$/.test(t)) return { fecha: mas(hoy, 1) };
      if (/^pasado manana$/.test(t)) return { fecha: mas(hoy, 2) };
      if ((m = /^(?:(?:el|on|este|next) )?([a-z]+)$/.exec(t)) && m[1] in DIAS) return { fecha: mas(hoy, (DIAS[m[1]] - hoy.getDay() + 7) % 7 || 7) };
      if ((m = /^\+(\d{1,3})([dw])$/.exec(t))) return { fecha: mas(hoy, m[1] * (m[2] === "w" ? 7 : 1)) };
      if ((m = /^(?:el )?(\d{1,2})\/(\d{1,2})$/.exec(t))) { const f = proxima(+m[1], m[2] - 1, hoy); return f && { fecha: f }; }
      if ((m = /^(?:el )?(\d{1,2}) de ([a-z]+)$/.exec(t)) && MESES.includes(m[2])) { const f = proxima(+m[1], MESES.indexOf(m[2]), hoy); return f && { fecha: f }; }
      if ((m = /^(?:a las? |at )(\d{1,2})(?::(\d{2}))? ?(am|pm)?$/.exec(t)) || (m = /^(\d{1,2}):(\d{2})$/.exec(t))) { let h = +m[1]; if (m[3] === "pm" && h < 12) h += 12; if (m[3] === "am" && h === 12) h = 0; return h < 24 && +(m[2] || 0) < 60 ? { hora: String(h).padStart(2, "0") + ":" + (m[2] || "00") } : null; }
      if ((m = /^(?:cada|every) (dia|semana|mes|ano|day|week|month|year)$/.exec(t))) return { repite: p.join(" ").replace("dia", "día").replace("ano", "año") };
      return null;
    }
    function entender(linea, hoy = new Date()) {
      const q = { titulo: "", etiquetas: [] }; let ws = [];
      for (const m of linea.matchAll(/"([^"]*)"|(\S+)/g)) {
        const w = m[2];
        if (w === undefined) ws.push({ t: m[1], fija: true });
        else if (/^@[\p{L}\p{N}_-]+$/u.test(w)) q.proyecto = w.slice(1); else if (/^#[\p{L}\p{N}_-]+$/u.test(w)) q.etiquetas.push(w.slice(1));
        else if (w === "!") q.prioridad = "urgente"; else if (w === "!low") q.prioridad = "sin prisa"; else ws.push({ t: w });
      }
      // Las fechas cuentan al final o al principio: «Preparar la reunión del lunes con Ana» se queda igual
      const cabe = r => Object.keys(r).every(k => !(k in q));
      for (let sigue = true; sigue;) {
        sigue = false;
        for (let n = Math.min(4, ws.length); n && !sigue; n--) for (const fin of [true, false]) {
          const trozo = fin ? ws.slice(-n) : ws.slice(0, n); if (trozo.some(w => w.fija)) continue;
          const r = expresion(trozo.map(w => pliega(w.t)), hoy); if (!r || !cabe(r)) continue;
          Object.assign(q, r); ws = fin ? ws.slice(0, -n) : ws.slice(n); sigue = true; break;
        }
      }
      if (q.hora && !q.fecha) { const [h, m] = q.hora.split(":"), ya = hoy.getHours() * 60 + hoy.getMinutes(); q.fecha = mas(hoy, h * 60 + +m <= ya ? 1 : 0); }
      q.titulo = ws.map(w => w.t).join(" "); return q;
    }
    window.entenderTarea = entender;
    const dia = f => { const n = Math.round((f - mas(new Date(), 0)) / 864e5); return n === 0 ? "hoy" : n === 1 ? "mañana" : f.toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" }).replace(",", ""); };
    const campo = $("#nueva"), fichas = $("#entendido"), lista = $("#tareas"); let previas = "";
    const mirar = () => {
      const q = entender(campo.value), f = [["tarea", q.titulo], ["fecha", q.fecha && dia(q.fecha)], ["hora", q.hora], ["repite", q.repite], ["proyecto", q.proyecto], ["etiquetas", q.etiquetas.join(", ")], ["prioridad", q.prioridad]].filter(x => x[1]);
      const firma = JSON.stringify(f); if (firma === previas) return; previas = firma;
      const habia = new Map([...fichas.children].map(d => [d.dataset.k, d]));
      fichas.replaceChildren(...f.map(([k, v]) => { const d = habia.get(k) || nodo("div", {}, nodo("dt", { textContent: k }), nodo("dd")); d.dataset.k = k; $("dd", d).textContent = v; return d; }));
    };
    const TAREAS = ["Renovar el certificado hoy a las 9:30 ! @api", "Revisar la PR 42 hoy a las 18:00 @web", "Regar las plantas mañana"].map(t => ({ ...entender(t, mas(new Date(), 0)) }));
    const orden = q => (q.fecha ? q.fecha.getTime() : 9e15) + (q.hora ? parseInt(q.hora) * 36e5 + q.hora.slice(3) * 6e4 : 864e5 - 1);
    const pintar = reciente => {
      TAREAS.sort((a, b) => orden(a) - orden(b));
      lista.replaceChildren(...TAREAS.map(q => {
        const b = nodo("button", { type: "button", className: q === reciente ? "nueva" : "" }, nodo("span", { textContent: [q.fecha ? dia(q.fecha) : "", q.hora].filter(Boolean).join(" ") || "sin fecha" }), nodo("span", { textContent: (q.prioridad === "urgente" ? "! " : "") + q.titulo }), nodo("span", { textContent: q.proyecto ? "@" + q.proyecto : "" }));
        b.setAttribute("aria-pressed", !!q.hecha); b.addEventListener("click", () => { q.hecha = !q.hecha; b.setAttribute("aria-pressed", q.hecha); }); return nodo("li", {}, b);
      }));
    };
    campo.addEventListener("input", mirar); mirar(); pintar();
    $("#tarea").addEventListener("submit", e => {
      e.preventDefault(); const q = entender(campo.value); if (!q.titulo) return campo.focus();
      TAREAS.push(q); if (TAREAS.length > 7) { const i = TAREAS.findIndex(t => t !== q); TAREAS.splice(i, 1); } pintar(q); campo.value = ""; mirar(); campo.placeholder = "Dentista el 14 de enero a las 9:30 !low";
    });
    const reloj = () => { $("#hora-portatil").textContent = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }); }; reloj(); setInterval(reloj, 5000);
  }

  // ── Claude Duo: la regla de engine.rs, en pequeño ──
  {
    const caja = $("#turnos"), zona = $(".botones", caja), registro = $(".registro", caja); let estado, vueltas, firmas;
    const decir = (t, clase = "") => { registro.append(nodo("span", { className: clase, textContent: t })); };
    const poner = () => zona.replaceChildren(...({
      revision: [["a", "A aprueba su propia tarea", () => { decir("A  Error: you cannot review your own work: B has to review T1", "no"); zona.classList.remove("rechazo"); zona.offsetWidth; zona.classList.add("rechazo"); }],
        ["b", "B pide cambios", () => { vueltas++; decir(`B  asked for changes on T1 (round ${vueltas})`); estado = "cambios"; }],
        ["b", "B la aprueba", () => { decir("B  approved and merged T1", "si"); estado = "firma"; }]],
      cambios: [["a", "A corrige y la vuelve a entregar", () => { decir("A  submitted T1 for review"); estado = "revision"; }]],
      firma: [["a", "A firma", () => firmar("A")], ["b", "B firma", () => firmar("B")]].filter(([, t]) => !firmas.has(t[0])),
      fin: [["ab", "Empezar otra vez", () => empezar()]],
    })[estado].map(([clase, texto, hacer]) => { const b = nodo("button", { type: "button", className: clase, textContent: texto }); b.addEventListener("click", () => { hacer(); poner(); $("button", zona)?.focus({ preventScroll: true }); }); return b; }));
    const firmar = quien => { firmas.add(quien); decir(`${quien}  signed off the result`, "si"); if (firmas.size === 2) { decir("Los dos han firmado el mismo commit."); estado = "fin"; $$(".cintas").forEach(c => { if (!quieto) c.animate([{ clipPath: "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0 -10% 0)" }], { duration: 1500, easing: "cubic-bezier(.45,.05,.3,1)" }); }); } };
    const empezar = () => { estado = "revision"; vueltas = 0; firmas = new Set(); registro.replaceChildren(); decir("A  submitted T1 for review"); };
    empezar(); poner();
  }

  // ── El cohete del pie despega y vuelve a posarse ──
  $("#cohete").addEventListener("click", e => { const c = e.currentTarget; if (quieto || c.classList.contains("vuela")) return; c.classList.add("vuela"); c.addEventListener("animationend", a => { if (a.animationName === "despega") c.classList.remove("vuela"); }); });
}
