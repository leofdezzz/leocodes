# leo.leocodes.dev

Mi web personal. HTML, CSS y JavaScript, sin dependencias ni compilación. Al subir los cambios a `main`, GitHub Pages la actualiza.

## Los contadores

Los números, el muro de proyectos y la lista de colaboradores salen de `aportaciones.js`. Para regenerarlo, con [gh](https://cli.github.com) instalado y la sesión iniciada:

```sh
./actualizar.sh
```

Al abrir la web, el navegador pide a GitHub lo que se haya fusionado desde entonces y lo suma. Si GitHub no responde, se quedan los datos guardados. Conviene ejecutar el script de vez en cuando: esa petición trae 100 PR como mucho.

- **PR mías**: fusionadas en repositorios de otros, sin contar los míos.
- **Personas**: quienes tienen alguna PR fusionada en Calco, Launch, qtask o Claude Duo, sin contarme a mí ni a los bots.

## Archivos

- `index.html`: los textos y los proyectos
- `estilo.css`: el diseño. Cada franja define su fondo, su tinta y su acento
- `web.js`: contadores, muros, vídeos y reproductor de Calco
- `aportaciones.js`: lo genera `actualizar.sh`
- `descripciones.js`: qué es cada proyecto del muro, y en qué orden sale
- `img/portada.jpg`: la imagen que sale al compartir el enlace, con los números del día en que se hizo

Tipografías: Archivo y Martian Mono, con licencia SIL Open Font License. La guitarra de la demo de Calco es de TONE3000, con licencia MIT (`audio/LICENCIA.txt`).
