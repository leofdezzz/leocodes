/* Resaltado de sintaxis mínimo y números que se pueden arrastrar. */
(() => {
  const CLAVES = new Set("fn let mut pub use match return if else for while loop impl struct const static def class import from in not and or try except finally with as self None True False void float int bool unsigned long case switch break continue default function new async await true false typedef".split(" "));
  const PARTES = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|#(?!\w)[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(\d[\d_]*(?:\.\d+)?f?)\b|([A-Za-z_]\w*)(?=(\s*\()?)/g;

  window.resaltar = texto => {
    const f = document.createDocumentFragment(); let i = 0;
    const pon = (t, c) => { if (!c) return f.append(t); const s = document.createElement("span"); s.className = c; s.textContent = t; f.append(s); };
    for (const m of texto.matchAll(PARTES)) {
      if (m.index > i) pon(texto.slice(i, m.index));
      pon(m[0], m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : CLAVES.has(m[4]) ? "k" : m[5] ? "f" : "");
      i = m.index + m[0].length;
    }
    pon(texto.slice(i)); return f;
  };

  // Un número dentro del código que se cambia arrastrando o con las flechas.
  window.ajuste = ({ nombre, valor, min, max, paso = .01, alCambiar }) => {
    const n = document.createElement("span"); let v = valor;
    n.className = "ajuste"; n.tabIndex = 0; n.setAttribute("role", "spinbutton"); n.setAttribute("aria-label", nombre);
    n.setAttribute("aria-valuemin", min); n.setAttribute("aria-valuemax", max);
    const pon = x => { v = Math.min(max, Math.max(min, Math.round(x / paso) * paso)); n.textContent = v.toFixed(2); n.setAttribute("aria-valuenow", v.toFixed(2)); alCambiar(v); };
    n.addEventListener("pointerdown", e => {
      const x0 = e.clientX, v0 = v; n.setPointerCapture(e.pointerId);
      const mover = m => pon(v0 + (m.clientX - x0) * (max - min) / 220);
      n.addEventListener("pointermove", mover);
      n.addEventListener("lostpointercapture", () => n.removeEventListener("pointermove", mover), { once: true });
    });
    n.addEventListener("keydown", e => {
      const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (!d) return;
      e.preventDefault(); e.stopPropagation(); pon(v + d * paso);
    });
    pon(valor); return n;
  };
})();
