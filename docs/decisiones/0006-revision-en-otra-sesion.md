# 0006. Revisión de cada PR en otra sesión

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

La sesión de IA que escribe un cambio tiende a dar por buenas sus propias suposiciones. En un proyecto de una sola persona tampoco hay un compañero que revise.

## Decisión

Cada PR se revisa en una sesión de IA nueva, que no participó en el cambio.

- **Recibe:** el issue de la fase, la visión, la hoja de ruta, las decisiones y el diff.
- **No recibe:** la conversación en la que se escribió el cambio.
- **Entrega:** un comentario en el PR con los hallazgos ordenados por gravedad. No modifica archivos ni integra.
- **Después:** el autor decide qué se corrige y qué no, y la respuesta queda en el PR.

## Alternativas

- **Revisar en la misma sesión:** es más barato, pero arrastra las mismas suposiciones.
- **Una revisión automática en GitHub Actions:** no depende de que alguien la inicie, pero exige guardar una credencial en el repositorio. Se puede reconsiderar más adelante.

## Consecuencias

- Cada fase consume una sesión adicional.
- La documentación debe bastar para entender el cambio. Si al revisor le falta contexto, falta documentación.
- La revisión no sustituye a las pruebas ni al criterio del autor.
