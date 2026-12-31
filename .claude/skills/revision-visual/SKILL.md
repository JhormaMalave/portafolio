---
name: revision-visual
description: Revisa el aspecto de una página en localhost con capturas en los tamaños de referencia y en los modos día y noche. Úsala después de cambiar HTML, CSS o componentes visibles.
argument-hint: '[ruta, por ejemplo /]'
---

# Revisión visual

Página: $ARGUMENTS (si está vacío, usa `/`).

## 1. Capturar

Mira siempre la **versión compilada**: Astro ordena los estilos de otra forma al desarrollar y puede ocultar fallos que sí se publican. Desde la carpeta que has cambiado:

```bash
npm run build && npm run preview
```

Anota la dirección que muestra. No des por hecho el puerto: si está ocupado por otra copia del sitio, Astro usa otro.

Haz una captura por cada tamaño y modo, con esa dirección y la ruta de la página en la primera línea. Ejecuta el bloque completo en una sola llamada:

```bash
PAGINA="http://localhost:PUERTO/RUTA"
npx playwright screenshot --full-page --viewport-size=1366,768 --color-scheme=light "$PAGINA" test-results/visual/escritorio-dia.png
npx playwright screenshot --full-page --viewport-size=390,844 --color-scheme=light "$PAGINA" test-results/visual/movil-dia.png
npx playwright screenshot --full-page --viewport-size=1366,768 --color-scheme=dark "$PAGINA" test-results/visual/escritorio-noche.png
npx playwright screenshot --full-page --viewport-size=390,844 --color-scheme=dark "$PAGINA" test-results/visual/movil-noche.png
```

Cuando la página exista en los dos idiomas, repite con el otro: los textos cambian de longitud.

## 2. Mirar

Abre cada imagen y comprueba:

- que no haya texto cortado, elementos superpuestos ni desplazamiento horizontal;
- que el CV y el contacto estén a la vista, desde la fase 5;
- que el día y la noche tengan el mismo contenido;
- lo que indica `.claude/rules/diseno.md`.

Recorre también la página con el tabulador: el foco debe verse siempre y seguir un orden lógico.

## 3. Informar

Enseña las capturas al autor y enumera los problemas, con el tamaño y el modo en que aparecen. Separa lo que has visto de lo que supones. Detén el servidor si lo arrancaste tú (`npx astro preview stop`).
