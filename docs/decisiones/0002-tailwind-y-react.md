# 0002. Tailwind para maquetar y React solo donde haya interacción real

- **Estado:** Sustituida en parte por la [0012](0012-css-propio.md), que descarta Tailwind. Lo relativo a React sigue vigente
- **Fecha:** 2026-12-30

## Contexto

El diseño depende de biseles, barras de título y dos paletas muy distintas. Además, hay pocas piezas interactivas.

## Decisión

- Tailwind CSS se usa para la maquetación: espacios, columnas y tamaños.
- Los colores, biseles y tipografías se definen como variables CSS, y Tailwind las consume.
- Los selectores de idioma y de modo no usan React: el primero es un enlace y el segundo, un script pequeño.
- React se reserva para la terminal interactiva de la fase 8.

## Alternativas

- **Solo CSS propio:** menos dependencias, pero hay que mantener a mano una escala de tamaños y espacios.
- **Una librería de estilo retro ya hecha:** es más rápida, pero da el aspecto de plantilla que se quiere evitar.
- **React para todos los controles:** añade JavaScript a todas las páginas sin beneficio para quien visita.

## Consecuencias

- Los componentes no llevan colores escritos a mano, solo variables.
- React no se instala hasta la fase 8. Si esa fase se descarta, el sitio no lo incluye.
