# leo.leocodes.dev

Mi web personal, con forma de escritorio Linux de mosaico. HTML, CSS y JavaScript, sin dependencias ni compilación.

## Añadir un proyecto

Abre `proyectos.js` y pega un bloque donde quieras que aparezca:

```js
{
  nombre: "mi-proyecto",
  texto: "Qué hace y para quién, en una o dos frases.",
  hecho: "Rust, SQLite",
  enlaces: { "Código": "https://github.com/leofdezzz/mi-proyecto" },
  archivo: "src/main.rs",
  codigo: String.raw`fn main() {
    println!("hola");
}`,
},
```

Solo `nombre` y `texto` son obligatorios. También puedes añadir `imagen` y `alt`, o una de las simulaciones con `demo`.
Al subir los cambios a `main`, GitHub Pages actualiza la web.

## Archivos

- `proyectos.js`: proyectos y datos de contacto
- `index.html`: textos de inicio y "Sobre mí"
- `estilo.css`: temas, tipografía y diseño
- `escritorio.js`: gestor de ventanas en mosaico
- `demos.js`: simulaciones interactivas
- `codigo.js`: resaltado de sintaxis y números arrastrables
- `web.js`: fondo, buscador, atajos y contenido

Tipografías: Archivo y Martian Mono, con licencia SIL Open Font License. Viento: Open-Meteo.
