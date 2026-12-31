# 0010. Diseño visual y tipografía propia

- **Estado:** Sustituida en parte por la [0012](0012-css-propio.md), que descarta Tailwind. El resto sigue vigente
- **Fecha:** 2026-12-31

## Contexto

La [decisión 0005](0005-dia-y-noche.md) fijó dos aspectos con el mismo HTML. Falta concretarlos sin copiar un sistema conocido ni parecer una plantilla.

## Decisión

- **Día:** grises cálidos y barras de título de color teja. Se evitan el azul y el verde azulado que todo el mundo asocia con Windows.
- **Noche:** un solo color, ámbar, con barras de título en vídeo inverso y líneas de barrido fijas.
- **Títulos:** «Fósforo», una tipografía pixelada dibujada para este sitio. Se genera con `npm run fuente` a partir de un archivo de texto.
- **Textos:** tipografías que ya tiene quien visita el sitio, proporcionales de día y de ancho fijo de noche. No se descarga ni se distribuye ninguna.
- **Ventanas:** son secciones con título. No llevan botones de cerrar o minimizar, porque nada debe parecer pulsable sin serlo.
- **Barra de tareas:** es el menú. Está abajo en escritorio y arriba en móvil, con el contacto y el CV. Queda fija mientras se lee, salvo en pantallas de menos de unos 370 px o con la letra muy ampliada, donde taparía el contenido.
- **Colores:** viven en `src/styles/tokens.css` con `light-dark()`, que sigue al sistema aunque no haya JavaScript.

## Alternativas

- **Una tipografía pixelada libre:** es más rápida, pero ya aparece en muchos sitios y añade una licencia que vigilar.
- **Ventanas que se arrastran o se cierran:** es más fiel a la época, a costa de estorbar a quien solo quiere leer.
- **Los colores de Windows 95:** se reconocen al instante, pero son de otro y es lo que haría cualquiera.

## Consecuencias

- La tipografía solo tiene los caracteres del español y del inglés. Si falta uno, una prueba lo detecta.
- Se ve nítida en múltiplos de 12 px; otros tamaños saldrían borrosos.
- `light-dark()` necesita un navegador de 2024 o posterior. En uno anterior se ven siempre los colores de día y no aparece el botón de modo.
- Tailwind se añade en la fase 5, al construir la estructura definitiva. Usará estas mismas variables.
