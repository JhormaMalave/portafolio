# 0005. Dos aspectos con el mismo HTML

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

El sitio necesita modo día y modo noche, y un estilo nostálgico que no parezca una plantilla. Invertir los colores de un mismo diseño sería lo habitual y lo menos interesante.

## Decisión

- **Día:** escritorio de los 90, con grises cálidos, biseles, barras de título y barra de tareas.
- **Noche:** monitor de fósforo, con texto ámbar sobre fondo casi negro.
- El HTML y el contenido son los mismos. Solo cambian las variables CSS.
- Todos los recursos gráficos son propios.

## Alternativas

- **Una única estética con dos paletas:** más simple, pero menos memorable.
- **Dos diseños con estructura distinta:** más libertad, a cambio de mantener y probar dos sitios.

## Consecuencias

- Cada componente debe diseñarse y probarse en los dos modos.
- Los biseles no pueden ser la única señal de que algo es un botón, porque de noche cambian.
- El aspecto concreto se decide con el prototipo de la fase 4, que necesita la aprobación del autor.
