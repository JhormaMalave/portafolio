# 0012. CSS propio, sin Tailwind

- **Estado:** Aceptada. Sustituye la parte de Tailwind de la [0002](0002-tailwind-y-react.md) y de la [0010](0010-diseno-visual.md)
- **Fecha:** 2026-12-31

## Contexto

La decisión 0002 eligió Tailwind antes de que existiera el diseño. El prototipo se hizo con CSS propio y variables para no instalar nada, y el resultado ocupa pocos cientos de líneas.

## Decisión

No instalar Tailwind. Los estilos se reparten así:

- `src/styles/tokens.css`: colores, biseles y tipografías.
- `src/styles/estructura.css`: lo común a todas las páginas. Va en una capa (`@layer`), así que los estilos de cada página siempre ganan.
- Un archivo por contenido concreto, cuando haga falta.

Los componentes siguen sin usar colores sueltos. React se mantiene como decía la 0002: solo si se hace la terminal de la fase 8.

## Alternativas

- **Instalar Tailwind como estaba previsto:** aporta una escala de medidas y es conocido, pero buena parte de este diseño (biseles, tramas, `light-dark()`) habría que escribirla igualmente en CSS. Serían dos formas de hacer lo mismo.
- **Decidirlo más adelante:** migrar cuesta más cuantas más páginas haya.

## Consecuencias

- Hay una dependencia menos que actualizar.
- La coherencia de las medidas depende de la revisión, no de una herramienta.
- El sitio no demuestra experiencia con Tailwind. Si importa, se verá en otros proyectos.
