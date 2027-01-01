# 0018. Lanzamiento sin buscadores y con la dirección actual

- **Estado:** Aceptada
- **Fecha:** 2027-01-01

## Contexto

El sitio está completo. Falta decidir en qué dirección vive, si aparece en los buscadores y cómo se comprueba su calidad.

## Decisión

- El sitio se queda en `https://portafolio.jhormamalave.workers.dev`, que es gratis y usa HTTPS.
- Sigue pidiendo a los buscadores que no lo muestren. El autor comparte el enlace directamente. Se cambia en `src/visibility.ts`. Los PDF no pueden llevar esa etiqueta, así que lo piden con una cabecera en `public/_headers`. Cloudflare no publica si falta uno de los dos avisos; para mostrar el sitio hay que quitar también la cabecera y `test:hidden` y cambiar su prueba, en el mismo PR.
- Cada página tiene su descripción, su dirección principal y la imagen para compartir. El mapa del sitio sale de la lista de páginas.
- La imagen para compartir se genera con `npm run share` a partir de la portada, y se guarda en el repositorio.
- axe revisa la accesibilidad de todas las páginas en cada PR.
- Lighthouse se ejecuta a mano antes de un cambio importante y no forma parte del proyecto.

## Alternativas

- **Un dominio propio:** es más fácil de recordar, a cambio de un pago anual. Se puede añadir después: basta con cambiar `site` en `astro.config.ts` y redirigir la dirección actual.
- **Aparecer en los buscadores desde el principio:** llegaría a más gente. El autor prefiere decidir cuándo.
- **Lighthouse en cada PR:** avisaría antes, pero su nota de rendimiento varía entre ejecuciones y bloquearía cambios sin motivo.
- **`@astrojs/sitemap`:** hace lo mismo con una dependencia más. Aquí bastan unas pocas líneas.

## Consecuencias

- Mientras el sitio esté oculto, Lighthouse baja la nota de SEO a propósito. Para medir el resto, se compila con `HIDDEN_FROM_SEARCH=false` en local.
- Pedir que no se muestre no lo hace privado: cualquiera con el enlace puede verlo, y el repositorio es público.
- Si cambian el nombre o el cargo, hay que repetir `npm run share`.
- `npm audit` mantiene seis avisos que llegan por `svgo`, una dependencia de Astro que aún no admite las versiones corregidas. Ese código solo se ejecuta con una opción de Astro que aquí no está activada, y el sitio publicado no lo incluye ([decisión 0007](0007-herramientas-de-calidad.md)).
- Los avisos de `ws` se resuelven fijando la versión corregida en `overrides`. Esa línea se quita cuando `miniflare` la incluya.
