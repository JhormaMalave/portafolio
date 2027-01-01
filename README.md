# Portafolio

Portafolio de un desarrollador que trabaja con Ruby on Rails, React y TypeScript, construido con IA y con cada paso a la vista. El repositorio forma parte de lo que se muestra: aquí se puede ver qué se definió, qué se delegó, cómo se verificó y quién decidió.

> **Estado:** fase 9, lanzamiento. El sitio está completo en español e inglés.

**[Ver el sitio](https://portafolio.jhormamalave.workers.dev)**

## Por dónde empezar

| Si quieres saber…                            | Lee                                                |
| -------------------------------------------- | -------------------------------------------------- |
| Qué se construye, para quién y por qué       | [Visión](docs/vision.md)                           |
| Qué fases hay y cuándo se dan por terminadas | [Hoja de ruta](docs/hoja-de-ruta.md)               |
| Por qué se eligió cada cosa                  | [Decisiones](docs/decisiones/README.md)            |
| Cómo está configurada la IA y por qué        | [Configuración de IA](docs/configuracion-de-ia.md) |
| Cómo se publica                              | [Despliegue](docs/despliegue.md)                   |
| Cómo es el diseño y con qué contraste        | [Diseño](docs/diseno.md)                           |

## Cómo ejecutarlo

Necesitas la versión de Node indicada en [`.nvmrc`](.nvmrc).

```bash
npm ci
npm run dev
```

El sitio queda en `http://localhost:4321`.

| Comando          | Qué hace                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `npm run check`  | Comprueba formato, linter y tipos                                                            |
| `npm test`       | Prueba los hooks, la tipografía y el contenido, compila el sitio y lo prueba en un navegador |
| `npm run format` | Corrige el formato                                                                           |
| `npm run cv`     | Regenera el CV en PDF, en los dos idiomas                                                    |
| `npm run share`  | Regenera la imagen que se ve al compartir el sitio                                           |

La primera vez que ejecutes las pruebas, instala antes el navegador con `npx playwright install --only-shell chromium`.

## Cómo se trabaja

1. Cada fase tiene un issue con su alcance y sus criterios de aceptación.
2. El trabajo se hace en una rama y llega a `main` por PR.
3. Otra sesión de IA, que no escribió el cambio, revisa el PR.
4. Una persona lee los hallazgos, decide y aprueba.
5. El PR se integra con squash: queda un commit por fase en `main`.

El motivo de este flujo está en la [decisión 0004](docs/decisiones/0004-flujo-de-trabajo.md).

## Licencia

El código, el diseño, los dibujos, la tipografía y la documentación llevan licencia [MIT](LICENSE). Los textos de `src/content/`, el nombre y los datos del autor, su CV y las imágenes `public/share-*.png` no: tienen todos los derechos reservados. El motivo está en la [decisión 0017](docs/decisiones/0017-licencia.md).
