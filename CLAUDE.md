# Portafolio

Portafolio en Astro con TypeScript, en español e inglés. El repositorio es público y forma parte de lo que se muestra.

Escribe en español la documentación, los comentarios, los issues, los PR y los commits. **Los nombres del código van en inglés** ([decisión 0015](docs/decisiones/0015-codigo-en-ingles.md)).

## Antes de empezar

- Lee la fase actual en [docs/hoja-de-ruta.md](docs/hoja-de-ruta.md) y su issue. No adelantes trabajo de otras fases.
- Mira [docs/verificaciones-pendientes.md](docs/verificaciones-pendientes.md): si algo ya se puede comprobar, díselo al autor.
- Consulta [docs/decisiones/](docs/decisiones/README.md) antes de proponer una herramienta o un cambio de rumbo.
- El público y los principios de diseño están en [docs/vision.md](docs/vision.md).

## Comandos

- `npm run check`: formato, linter y tipos.
- `npm test`: hooks, tipografía, contenido, compilación y pruebas en el navegador.

Ejecuta los dos antes de dar un cambio por terminado y di qué resultado dieron.

## Aprobación del autor

Pide permiso antes de instalar algo, hacer push, abrir un PR, publicar un comentario o integrar. Al terminar una fase, detente.

## Lo que no se hace

- Inventar proyectos, métricas o experiencia. El contenido de ejemplo se marca como tal.
- Escribir datos personales, claves o rutas de tu máquina en el repositorio.
- Trabajar directamente en `main`: cada fase usa una rama `fase-N-tema` y un PR.
- Dar por hecho algo que no se comprobó. Si falta una comprobación, dilo.
