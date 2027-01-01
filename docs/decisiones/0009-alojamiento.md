# 0009. Cloudflare Workers como alojamiento

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

El sitio es estático. Hace falta publicarlo sin coste, ver cada PR antes de integrarlo y, más adelante, usar un dominio propio. Cuando se tomó esta decisión, GitHub Actions no se ejecutaba por un bloqueo de la cuenta, ya resuelto ([issue #2](https://github.com/JhormaMalave/portafolio/issues/2)). Por eso se buscó un alojamiento que compilara por su cuenta.

## Decisión

- Usar Cloudflare Workers solo con archivos estáticos, sin código en el servidor.
- Conectar el repositorio con la integración de Cloudflare: `main` se publica y las demás ramas generan una vista previa.
- Compilar con `npm run build:cloudflare`, que antes comprueba formato, linter, tipos y hooks. Si algo falla, no se publica.
- Usar `wrangler`, la herramienta que la integración ejecuta por defecto, con la versión fijada en el proyecto.

## Alternativas

| Opción              | A favor                                               | Por qué no                                                                                      |
| ------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Netlify             | Fácil de configurar, con vistas previas ilimitadas    | El plan gratuito da 300 créditos al mes y cada publicación gasta 15; las visitas también gastan |
| Vercel              | Muy fácil de configurar                               | El plan gratuito solo permite uso personal no comercial, dudoso si el autor ofrece servicios    |
| GitHub Pages        | Todo queda en GitHub                                  | Necesita Actions para compilar Astro y no ofrece vistas previas por PR                          |
| Cloudflare Pages    | Pensado para sitios estáticos                         | Cloudflare recomienda Workers para proyectos nuevos                                             |
| La herramienta `cf` | Cloudflare la recomienda como herramienta por defecto | Es más nueva y la integración usa `wrangler` por defecto                                        |

Los límites se consultaron en la fecha de esta decisión y pueden cambiar.

## Consecuencias

- La compilación de Cloudflare comprueba el código en Linux, pero no ejecuta Playwright. No sustituye a la CI.
- La clave que usa Cloudflare para publicar se genera y se guarda en Cloudflare. El repositorio no contiene secretos.
- Las vistas previas son públicas para quien tenga el enlace.
- `wrangler` sumaba tres avisos a `npm audit`, todos por `ws`, que usa su servidor de pruebas local. Se resolvieron en la fase 9 ([decisión 0018](0018-lanzamiento.md)).
- La página de error 404 se configura en `wrangler.jsonc` y llegó con las demás, en la fase 7 ([decisión 0014](0014-reparto-de-paginas.md)).
