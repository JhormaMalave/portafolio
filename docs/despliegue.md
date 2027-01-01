# Despliegue

El sitio se publica en Cloudflare Workers. El motivo está en la [decisión 0009](decisiones/0009-alojamiento.md).

| Cambio                                     | Qué hace Cloudflare                                                    |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| Un commit en `main`                        | Compila y publica el sitio                                             |
| Un commit en otra rama                     | Compila y crea una vista previa, con el enlace en un comentario del PR |
| Un error de formato, linter, tipos o hooks | Detiene la compilación y no publica                                    |
| Un sitio sin portada                       | Detiene la compilación y no publica                                    |
| Una página visible para los buscadores     | Detiene la compilación y no publica                                    |
| Una dirección que no existe                | Responde 404 con la página de error del sitio                          |

Las direcciones siguen esta forma:

- Sitio: `https://portafolio.jhormamalave.workers.dev`
- Vista previa de una rama: `https://RAMA-portafolio.jhormamalave.workers.dev`. Siempre muestra el último commit.
- Vista previa de un despliegue: `https://ID-portafolio.jhormamalave.workers.dev`. No cambia nunca. Es la que enlaza el comentario de Cloudflare en el PR.

Cloudflare pide a los buscadores que no indexen las vistas previas. En ellas, una dirección que no existe responde 404 con un «Not found» de Cloudflare, no con la página de error del sitio.

## Ajustes en Cloudflare

Estos valores viven en el panel de Cloudflare, no en el repositorio (Settings → Build):

| Ajuste                  | Valor                                                              |
| ----------------------- | ------------------------------------------------------------------ |
| Repositorio             | `JhormaMalave/portafolio`, el único al que Cloudflare tiene acceso |
| Rama de producción      | `main`                                                             |
| Vistas previas          | Activadas                                                          |
| Enlaces de vista previa | Activados en Domains → Worker URL → Preview                        |
| Build command           | `npm run build:cloudflare`                                         |
| Deploy command          | `npx wrangler deploy`                                              |
| Preview command         | `npx wrangler preview`                                             |

El nombre del Worker debe ser `portafolio`, igual que en [`wrangler.jsonc`](../wrangler.jsonc). La versión de Node sale de `.nvmrc`.

Al conectar un repositorio, Cloudflare compila enseguida la rama de producción. Si `main` todavía no tiene el script `build:cloudflare`, esa primera compilación falla con «Missing script» y no publica nada. No hay que relanzarla: se publica al integrar el PR que añade la configuración.

Los enlaces de vista previa también están activados en `wrangler.jsonc`, pero Cloudflare solo lee ese valor al publicar `main`. Antes de la primera publicación hay que activarlos en el panel; si no, el comentario del PR dice «No Preview URL».

## Probarlo en local

```bash
npm run build
npx wrangler dev
```

No hace falta una cuenta para esto. La publicación la hace Cloudflare; no se publica desde un ordenador personal.

## Volver a una versión anterior

En el panel de Cloudflare, en Deployments, se puede activar una versión previa. Después hay que revertir el cambio en `main` con un PR; si no, la siguiente publicación lo traería de vuelta.
