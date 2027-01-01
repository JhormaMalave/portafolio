# Hoja de ruta

Las fases se hacen en orden y de una en una. Al terminar cada una, el trabajo se detiene hasta que el autor la revisa.

## Criterios comunes a todas las fases

- El trabajo llega a `main` por un PR que cierra el issue de la fase.
- Otra sesión revisó el PR y cada hallazgo tiene respuesta.
- El linter y las pruebas pasan. Este criterio se aplica desde la fase 1, que es la que los crea.
- Las decisiones nuevas están en [`docs/decisiones/`](decisiones/README.md).
- El autor aprobó el resultado.
- Las casillas de la fase se marcan en su propio PR, aquí y en el issue, cuando se ha comprobado cada criterio.

El issue de cada fase indica además qué queda fuera de su alcance.

Lo que no se ha podido comprobar está en [verificaciones pendientes](verificaciones-pendientes.md), con los pasos para hacerlo.

## Tamaños de referencia

Los criterios visuales se comprueban a 1366×768 (escritorio) y a 390×844 (móvil).

## Fase 0: Documentación

**Alcance:** dejar por escrito qué se construye, en qué orden y por qué.

**Issue:** [#1](https://github.com/JhormaMalave/portafolio/issues/1)

- [x] Existen la visión, la hoja de ruta y el README.
- [x] Las propuestas aprobadas están registradas como decisiones; la primera explica por qué Astro.
- [x] Hay plantillas de issue y de PR.
- [x] Cada fase tiene su issue en GitHub.
- [x] `main` solo admite cambios por PR y con squash.

## Fase 1: Base técnica

**Alcance:** un proyecto Astro mínimo en el que los errores no puedan llegar a `main`.

**Issue:** [#2](https://github.com/JhormaMalave/portafolio/issues/2)

- [x] Astro funciona en local con TypeScript estricto.
- [x] La versión de Node está fijada en el repositorio.
- [x] Un solo comando ejecuta linter, formato y tipos.
- [x] Playwright comprueba que la página inicial carga.
- [x] La CI ejecuta todo en cada PR y GitHub impide integrar si algo falla.
- [x] Se comprobó con un error intencionado que la CI bloquea.

## Fase 2: Configuración de IA

**Alcance:** que cualquier sesión de IA trabaje con las mismas reglas, y que cada pieza tenga un motivo escrito.

**Issue:** [#3](https://github.com/JhormaMalave/portafolio/issues/3)

- [x] `CLAUDE.md` contiene solo lo necesario en cada sesión y enlaza a `docs/`.
- [x] Hay reglas de diseño, de contenido bilingüe y de pruebas.
- [x] Hay skills para iniciar una fase y hacer una revisión visual.
- [x] Un hook aplica el formato y los permisos impiden el push directo a `main`.
- [x] Se probó cada hook y cada permiso, también en el caso que deben bloquear.

## Fase 3: Despliegue

**Alcance:** publicar el sitio y poder ver cada PR antes de integrarlo.

**Issue:** [#4](https://github.com/JhormaMalave/portafolio/issues/4)

- [x] El alojamiento está elegido y registrado como decisión.
- [x] `main` se publica automáticamente.
- [x] Cada PR tiene su propia vista previa.
- [x] No hay secretos en el repositorio.

## Fase 4: Diseño

**Alcance:** un prototipo de los modos día y noche. No se construye ninguna página hasta que el autor lo apruebe.

**Issue:** [#5](https://github.com/JhormaMalave/portafolio/issues/5)

- [x] El prototipo muestra los dos modos con el mismo HTML.
- [x] En los dos tamaños de referencia no hay desplazamiento horizontal, texto cortado ni elementos superpuestos por error.
- [x] Los colores cumplen WCAG AA, con los valores medidos.
- [x] Colores, biseles y tipografías están definidos como variables.
- [x] Los recursos gráficos son propios.
- [x] La licencia de cada tipografía permite usarla en la web y redistribuirla en un repositorio público.
- [x] El autor aprobó el prototipo.

## Fase 5: Estructura

**Alcance:** ventanas, barra de tareas, menú y selectores de idioma y de modo.

**Issue:** [#6](https://github.com/JhormaMalave/portafolio/issues/6)

- [x] Se navega con un clic o con teclado, con el foco siempre visible.
- [x] El CV y el contacto están visibles en todas las páginas. Hasta la fase 6 pueden ser enlaces de ejemplo, marcados como tales.
- [x] La forma de las direcciones y el idioma por defecto están registrados como decisión.
- [x] El selector de idioma lleva a la misma página en el otro idioma.
- [x] El modo elegido se recuerda y la página no parpadea al cargar.
- [x] En móvil hay una sola columna.
- [x] Con `prefers-reduced-motion` activado no hay animaciones, y hay una prueba que lo comprueba.
- [x] Hay pruebas de menú, idioma y modo.

## Fase 6: Contenido

**Alcance:** el esquema de los proyectos y los textos en ambos idiomas.

**Issue:** [#7](https://github.com/JhormaMalave/portafolio/issues/7)

- [x] El esquema define los campos obligatorios de un proyecto.
- [x] El build falla si falta un campo o una traducción, y hay una prueba de cada caso.
- [x] Hay una skill para agregar un proyecto, probada con uno real.
- [x] Hay dos o tres proyectos reales, al menos uno con Rails y React.
- [x] El CV y los enlaces de contacto son los definitivos y funcionan.
- [x] El autor confirmó que todos los datos son ciertos.

## Fase 7: Páginas

**Alcance:** inicio, proyectos, cómo trabajo y contacto.

**Issue:** [#8](https://github.com/JhormaMalave/portafolio/issues/8)

- [x] Las cuatro páginas existen en ambos idiomas y siguen el prototipo aprobado.
- [x] La portada dice quién es el autor, qué hace y cómo contactarlo sin desplazarse, en los dos tamaños de referencia.
- [x] «Cómo trabajo» enlaza a evidencia real de este repositorio.
- [x] No queda contenido de ejemplo.

## Fase 8: Terminal interactiva (opcional)

**Alcance:** un extra para quien quiera curiosear. Antes de empezar, el autor decide si se hace.

**Issue:** [#9](https://github.com/JhormaMalave/portafolio/issues/9)

- [x] Todo lo que ofrece la terminal también está en el menú.
- [x] Funciona con teclado y con lector de pantalla. Falta probarla con [un lector real](verificaciones-pendientes.md).
- [x] Su JavaScript solo se carga donde se usa.

## Fase 9: Lanzamiento

**Alcance:** las últimas comprobaciones y el dominio definitivo.

**Issue:** [#10](https://github.com/JhormaMalave/portafolio/issues/10)

- [x] Lighthouse da 95 o más en rendimiento, accesibilidad, buenas prácticas y SEO, en todas las páginas, en móvil y escritorio. Se midió sin el bloqueo a los buscadores, que baja la nota de SEO a propósito ([decisión 0018](decisiones/0018-lanzamiento.md)).
- [ ] Se revisó la accesibilidad con una herramienta automática y a mano con teclado y lector de pantalla. Falta [la parte manual](verificaciones-pendientes.md).
- [x] Cada página tiene título, descripción, imagen para compartir y enlace a su versión en el otro idioma.
- [x] El dominio funciona con HTTPS.
- [x] La licencia está definida.
