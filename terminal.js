// Barra de tmux y terminal. Los datos son los mismos de la página: aportaciones.js y descripciones.js.
{
  const $ = s => document.querySelector(s), nodo = (tag, props = {}, ...h) => { const n = Object.assign(document.createElement(tag), props); n.append(...h); return n; };
  const { APORTACIONES: datos, DESCRIPCIONES: que } = window;

  // ── Barra ──
  const ventanas = [...document.querySelectorAll(".tmux nav a")], secciones = ventanas.map(a => $(a.hash));
  let actual = -1;
  const situar = () => {
    let k = 0; secciones.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) k = i; });
    if (k === actual) return; actual = k;
    ventanas.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    const barra = ventanas[k].parentElement; barra.scrollTo({ left: ventanas[k].offsetLeft - barra.clientWidth / 3 });
  };
  addEventListener("scroll", situar, { passive: true }); addEventListener("resize", situar); situar();
  const hora = () => { $("#reloj").textContent = new Date().toLocaleTimeString("es", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }); }; hora(); setInterval(hora, 5000);

  // ── Archivos ──
  const PROYECTOS = {
    calco: { texto: "Calca el sonido de guitarra de cualquier canción, en el navegador.", hecho: "TypeScript, Preact, WebGPU, WebAssembly", web: "https://leofdezzz.github.io/calco/", repo: "calco", ir: "#calco" },
    launch: { texto: "Graba el vídeo de tu proyecto y avisa cuando deja de ser verdad.", hecho: "JavaScript, Node, HyperFrames, FFmpeg", repo: "launch", ir: "#launch" },
    qtask: { texto: "Convierte un portátil viejo en una segunda pantalla para tus tareas y tu PC.", hecho: "Rust, Ratatui, SQLite", web: "https://leofdezzz.github.io/qtask/es/", repo: "qtask", ir: "#qtask" },
    "claude-duo": { texto: "Dos agentes de Claude Code que planean, programan y se revisan entre ellos.", hecho: "Rust, Ratatui, SQLite", web: "https://leofdezzz.github.io/claude-duo/", repo: "claude-duo", ir: "#duo" },
  };
  // Una línea es { t: texto, href? }. Así las tuberías trabajan con texto y los enlaces siguen vivos.
  const L = (t, href) => ({ t, href });
  const corto = r => r.split("/")[1];
  const contar = (lista, i) => Object.entries(lista.reduce((m, x) => (m[x[i]] = (m[x[i]] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const pr = ([r, n, t]) => L(`${corto(r)}#${n} ${t}`, `https://github.com/${r}/pull/${n}`);
  const carpeta = {
    proyectos: () => Object.keys(PROYECTOS).map(p => L(p, "https://github.com/leofdezzz/" + p)),
    aportaciones: () => contar(datos.prs, 0).map(([r]) => L(corto(r), "https://github.com/" + r)),
    gente: () => contar(datos.gente, 2).map(([g]) => L(g, "https://github.com/" + g)),
  };
  const QUIEN = [L("Leo Fernández, desarrollador full-stack en Algeciras."), L("Construyo herramientas libres y arreglo las de los demás."), L("https://github.com/leofdezzz", "https://github.com/leofdezzz")];
  const limpia = r => (r || "").replace(/^(~|\.)\//, "").replace(/\/+$/, "");
  function leer(ruta) {
    const [dir, archivo] = limpia(ruta).split("/"), nombre = archivo || dir;
    if (nombre === "quien-soy.txt") return QUIEN;
    const p = (!archivo || dir === "proyectos") && PROYECTOS[nombre];
    if (p) return [L(p.texto), L("Hecho con " + p.hecho), ...(p.web ? [L(p.web, p.web)] : []), L("https://github.com/leofdezzz/" + p.repo, "https://github.com/leofdezzz/" + p.repo)];
    if (!archivo || dir === "aportaciones") {
      const mias = datos.prs.filter(x => corto(x[0]).toLowerCase() === nombre.toLowerCase());
      if (mias.length) return [...(que[mias[0][0]] ? [L("# " + que[mias[0][0]])] : []), ...mias.map(pr)];
    }
    if (!archivo || dir === "gente") {
      const suyas = datos.gente.filter(x => x[2].toLowerCase() === nombre.toLowerCase());
      if (suyas.length) return suyas.map(([r, n]) => L(`${r}#${n}`, `https://github.com/leofdezzz/${r}/pull/${n}`));
    }
    throw carpeta[limpia(ruta)] ? `cat: ${ruta}: es un directorio. Prueba con ls ${ruta}` : `cat: ${ruta}: no existe el archivo o el directorio`;
  }

  // ── Órdenes: (argumentos, líneas que llegan por la tubería) → líneas ──
  const numero = (a, d) => { const i = a.findIndex(x => /^-n?\d*$/.test(x)); if (i < 0) return d; const n = parseInt(a[i].replace(/\D/g, "") || a[i + 1]); return Number.isFinite(n) ? n : d; };
  const entra = (nombre, dentro, a) => { if (dentro) return dentro; const f = a.filter(x => !x.startsWith("-") && !/^\d+$/.test(x))[0]; if (!f) throw `${nombre}: falta un archivo o una tubería`; return leer(f); };
  const ORDENES = {
    help: () => [
      "git log --oneline     mis PR fusionadas en proyectos de otros",
      "git shortlog -sn      cuántas en cada proyecto",
      "ls [carpeta]          proyectos, aportaciones o gente",
      "cat <nombre>          cat calco, cat sslx",
      "open <proyecto>       ir a su sección",
      "fastfetch             el equipo",
      "cohete                despegue",
      "clear, exit           limpiar, cerrar",
      "",
      "Hay tuberías con grep, head, tail, sort, uniq y wc:",
      "  git log --oneline | grep -i json | wc -l",
    ].map(t => L(t)),
    ls: a => {
      const r = limpia(a.filter(x => !x.startsWith("-"))[0]);
      if (!r || r === "~" || r === ".") return [...Object.keys(carpeta).map(c => L(c + "/")), L("quien-soy.txt")];
      if (carpeta[r]) return carpeta[r]();
      try { leer(r); return [L(r)]; } catch { throw `ls: no se puede acceder a '${r}': no existe el archivo o el directorio`; }
    },
    cat: (a, d) => a.length ? a.flatMap(leer) : entra("cat", d, a),
    git: a => {
      if (a[0] === "log") return [...datos.prs].reverse().slice(0, numero(a.slice(1), Infinity)).map(pr);
      if (a[0] === "shortlog") return contar(datos.prs, 0).map(([r, n]) => L(String(n).padStart(4) + "  " + r, "https://github.com/" + r));
      if (a[0] === "status") return [L("En la rama main"), L("nada para hacer commit, el árbol de trabajo está limpio")];
      if (a[0] === "blame") return [L("Para eso hice Launch: cat launch")];
      throw `git: '${a[0] || ""}' no está aquí. Prueba con git log o git shortlog -sn`;
    },
    grep: (a, d) => {
      const op = a.filter(x => /^-[a-z]+$/i.test(x)).join(""), resto = a.filter(x => !/^-[a-z]+$/i.test(x)); if (!resto.length) throw "uso: grep [-ivc] patrón [archivo]";
      let re; try { re = new RegExp(resto[0], op.includes("i") ? "i" : ""); } catch { throw `grep: patrón no válido: ${resto[0]}`; }
      const f = (d || entra("grep", d, resto.slice(1))).filter(l => re.test(l.t) !== op.includes("v")); return op.includes("c") ? [L(String(f.length))] : f;
    },
    head: (a, d) => entra("head", d, a).slice(0, numero(a, 10)),
    tail: (a, d) => { const n = numero(a, 10); return n ? entra("tail", d, a).slice(-n) : []; },
    wc: (a, d) => { const l = entra("wc", d, a); return [L(a.includes("-l") ? String(l.length) : `${l.length} ${l.reduce((s, x) => s + x.t.split(/\s+/).filter(Boolean).length, 0)} ${l.reduce((s, x) => s + new TextEncoder().encode(x.t).length + 1, 0)}`)]; },
    sort: (a, d) => { const op = a.filter(x => x[0] === "-").join(""), l = [...entra("sort", d, a)].sort((x, y) => op.includes("n") ? parseFloat(x.t) - parseFloat(y.t) || 0 : x.t.localeCompare(y.t)); return op.includes("r") ? l.reverse() : l; },
    uniq: (a, d) => { const o = []; for (const l of entra("uniq", d, a)) o.at(-1)?.l.t === l.t ? o.at(-1).n++ : o.push({ l, n: 1 }); return o.map(({ l, n }) => a.includes("-c") ? L(String(n).padStart(4) + " " + l.t, l.href) : l); },
    echo: a => [L(a.join(" "))],
    whoami: () => [L("leo")], pwd: () => [L("/home/leo")], hostname: () => [L("algeciras")],
    uname: a => [L(a.includes("-a") ? "Linux algeciras, con Hyprland" : "Linux")],
    date: () => [L(new Date().toLocaleString("es", { timeZone: "Europe/Madrid", dateStyle: "full", timeStyle: "short" }))],
    fastfetch: () => {
      const cohete = $(".pie pre").textContent.split("\n"), fichas = [...document.querySelectorAll(".pie dt")].slice(0, 5).map(d => `${d.textContent.padEnd(14)} ${d.nextElementSibling.textContent}`);
      if (innerWidth < 600) return fichas.map(t => L(t));
      return cohete.map((c, i) => L(c.padEnd(14) + (fichas[i - 2] || "")));
    },
    open: a => {
      const n = limpia(a[0]).split("/").pop(), p = PROYECTOS[n]; if (!p) throw `open: ${a[0] || ""}: elige entre ${Object.keys(PROYECTOS).join(", ")}`;
      $(p.ir).scrollIntoView(); if (innerWidth < 820) cerrar(); return [];
    },
    cohete: () => { cerrar(); $(".pie").scrollIntoView(); setTimeout(() => $("#cohete").click(), 700); return []; },
    history: () => historial.map((h, i) => L(String(i + 1).padStart(4) + "  " + h)),
    vim: () => { throw "vim: ya no saldrías nunca"; },
    sudo: () => { throw "leo no está en el archivo sudoers. Se informará del incidente."; },
    rm: () => { throw "rm: esto es un portfolio, no me hagas esto"; },
    clear: () => { salida.replaceChildren(); return []; },
    exit: () => { cerrar(); return []; },
  };
  Object.assign(ORDENES, { neofetch: ORDENES.fastfetch, man: ORDENES.help, nvim: ORDENES.vim, nano: ORDENES.vim, egrep: ORDENES.grep });

  // Palabras y tuberías, con comillas
  function partir(texto) {
    const tramos = [[]]; const re = /\s*(?:"([^"]*)"|'([^']*)'|(\|)|([^\s|"']+))/gy; let m;
    while ((m = re.exec(texto))) m[3] ? tramos.push([]) : tramos.at(-1).push(m[1] ?? m[2] ?? m[4]);
    return tramos;
  }
  function ejecutar(texto) {
    let l; const tramos = partir(texto);
    for (const [nombre, ...a] of tramos) {
      if (!nombre) throw "bash: error de sintaxis cerca de '|'";
      if (!Object.hasOwn(ORDENES, nombre)) throw `bash: ${nombre}: orden no encontrada. Escribe help`;
      l = ORDENES[nombre](a, l);
    }
    return l;
  }

  // ── Panel ──
  const panel = $("#terminal"), salida = $(".salida"), entrada = $("#entrada"), boton = $("#b-terminal"), historial = []; let puesto = 0, volver = null;
  const escribir = (l, clase = "") => salida.append(nodo("div", { className: clase }, l.href ? nodo("a", { href: l.href, textContent: l.t }) : l.t));
  function lanzar(texto) {
    texto = texto.trim();
    salida.append(nodo("div", { className: "eco" }, "$ ", nodo("span", { textContent: texto })));
    if (texto) {
      historial.push(texto); puesto = historial.length;
      try { ejecutar(texto).forEach(l => escribir(l)); } catch (e) { escribir(L(typeof e === "string" ? e : "bash: algo ha fallado"), "fallo"); if (typeof e !== "string") console.error(e); }
    }
    salida.scrollTop = salida.scrollHeight;
  }
  // Escribe la orden letra a letra antes de ejecutarla
  let tecleo = 0;
  function teclear(orden) {
    clearInterval(tecleo); if (matchMedia("(prefers-reduced-motion:reduce)").matches) return lanzar(orden);
    let i = 0; entrada.value = "";
    tecleo = setInterval(() => { entrada.value = orden.slice(0, ++i); if (i >= orden.length) { clearInterval(tecleo); setTimeout(() => { if (entrada.value === orden) { entrada.value = ""; lanzar(orden); } }, 180); } }, 24);
  }
  function abrir(orden) {
    if (panel.hidden) { volver = document.activeElement; panel.hidden = false; boton.setAttribute("aria-expanded", "true"); if (!salida.childElementCount && !orden) lanzar("help"); }
    if (orden) teclear(orden);
    entrada.focus({ preventScroll: true });
  }
  function cerrar() { if (panel.hidden) return; panel.hidden = true; boton.setAttribute("aria-expanded", "false"); volver?.focus?.({ preventScroll: true }); }
  $("#terminal form").addEventListener("submit", e => { e.preventDefault(); const t = entrada.value; entrada.value = ""; lanzar(t); });
  salida.addEventListener("click", e => { if (!e.target.closest("a") && !String(getSelection())) entrada.focus({ preventScroll: true }); });
  boton.addEventListener("click", () => panel.hidden ? abrir() : cerrar());
  document.querySelectorAll("[data-orden]").forEach(b => b.addEventListener("click", () => abrir(b.dataset.orden)));
  entrada.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); puesto = Math.max(0, Math.min(historial.length, puesto + (e.key === "ArrowUp" ? -1 : 1))); entrada.value = historial[puesto] || ""; }
    else if (e.key === "Tab" && !e.shiftKey && entrada.value) {
      e.preventDefault();
      const [, antes, palabra] = /^(.*?)([^\s|]*)$/.exec(entrada.value), primera = !antes.trim() || /\|\s*$/.test(antes);
      const [dir, resto] = palabra.includes("/") ? [palabra.slice(0, palabra.lastIndexOf("/")), palabra.slice(palabra.lastIndexOf("/") + 1)] : ["", palabra];
      const lista = primera ? Object.keys(ORDENES) : dir ? (carpeta[limpia(dir)]?.() || []).map(l => l.t) : [...Object.keys(carpeta).map(c => c + "/"), ...Object.values(carpeta).flatMap(f => f().map(l => l.t))];
      const van = [...new Set(lista)].filter(x => x.toLowerCase().startsWith(resto.toLowerCase())); if (!van.length) return;
      let comun = van[0]; for (const v of van) while (!v.toLowerCase().startsWith(comun.toLowerCase())) comun = comun.slice(0, -1);
      entrada.value = antes + (dir ? dir + "/" : "") + comun + (van.length === 1 && !comun.endsWith("/") ? " " : "");
      if (van.length > 1 && comun.length === resto.length) { escribir(L(van.join("  "))); salida.scrollTop = salida.scrollHeight; }
    } else if (e.ctrlKey && e.key === "l") { e.preventDefault(); salida.replaceChildren(); }
    else if (e.ctrlKey && e.key === "c" && !String(getSelection())) { entrada.value = ""; }
  });
  addEventListener("keydown", e => {
    if (e.key === "Escape") return cerrar();
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input,textarea")) return;
    if (e.key === "/") { e.preventDefault(); abrir(); }
    else if (secciones[e.key - 1]) secciones[e.key - 1].scrollIntoView();
  });
}
