# Decisiones

Un archivo por decisión. Si una decisión cambia, no se reescribe: se crea otra y la anterior se marca como «Sustituida por» la nueva, para que se vea cómo evolucionó el criterio.

| N.º                                     | Decisión                                                        | Estado                       |
| --------------------------------------- | --------------------------------------------------------------- | ---------------------------- |
| [0001](0001-astro.md)                   | Astro en lugar de Next.js o React con Vite                      | Aceptada                     |
| [0002](0002-tailwind-y-react.md)        | Tailwind para maquetar y React solo donde haya interacción real | Sustituida en parte por 0012 |
| [0003](0003-idiomas.md)                 | Español e inglés, con traducción obligatoria                    | Aceptada                     |
| [0004](0004-flujo-de-trabajo.md)        | Un issue, un PR y un commit por fase                            | Aceptada                     |
| [0005](0005-dia-y-noche.md)             | Dos aspectos con el mismo HTML                                  | Aceptada                     |
| [0006](0006-revision-en-otra-sesion.md) | Revisión de cada PR en otra sesión                              | Aceptada                     |
| [0007](0007-herramientas-de-calidad.md) | Herramientas de calidad y bloqueo en CI                         | Aceptada                     |
| [0008](0008-configuracion-de-ia.md)     | Configuración de IA pequeña, justificada y probada              | Aceptada                     |
| [0009](0009-alojamiento.md)             | Cloudflare Workers como alojamiento                             | Aceptada                     |
| [0010](0010-diseno-visual.md)           | Diseño visual y tipografía propia                               | Sustituida en parte por 0012 |
| [0011](0011-direcciones-por-idioma.md)  | Español en la raíz e inglés en `/en/`                           | Aceptada                     |
| [0012](0012-css-propio.md)              | CSS propio, sin Tailwind                                        | Aceptada                     |
| [0013](0013-contenido-validado.md)      | Contenido en archivos validados, con los dos idiomas juntos     | Aceptada                     |
| [0014](0014-reparto-de-paginas.md)      | Cuatro páginas, y nada que todavía no exista                    | Aceptada                     |
| [0015](0015-codigo-en-ingles.md)        | Nombres del código en inglés                                    | Aceptada                     |
| [0016](0016-terminal.md)                | Terminal con React, en su propia página                         | Aceptada                     |
| [0017](0017-licencia.md)                | MIT para el código, derechos reservados para el contenido       | Aceptada                     |
| [0018](0018-lanzamiento.md)             | Lanzamiento sin buscadores y con la dirección actual            | Aceptada                     |
| [0019](0019-cv-generado.md)             | El CV se genera desde el contenido del sitio                    | Aceptada                     |

## Formato

```markdown
# NNNN. Título

- **Estado:** Propuesta, Aceptada o Sustituida por NNNN
- **Fecha:** AAAA-MM-DD

## Contexto

## Decisión

## Alternativas

## Consecuencias
```
