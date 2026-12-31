# 0008. Configuración de IA pequeña, justificada y probada

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

Varias sesiones de IA trabajan en el repositorio y ninguna recuerda a las demás. Necesitan las mismas reglas, pero cada instrucción de más ocupa contexto y hace que se cumplan peor las importantes.

## Decisión

- `CLAUDE.md` solo contiene lo que hace falta en cada sesión. Lo específico va en reglas que se cargan según el archivo.
- Lo que se puede comprobar con código se hace con hooks y permisos, no con instrucciones.
- Los hooks se escriben en TypeScript, que Node ejecuta sin compilar, y pasan por el mismo linter, tipos y pruebas que el resto.
- Cada pieza tiene su motivo en [`docs/configuracion-de-ia.md`](../configuracion-de-ia.md).

## Alternativas

- **Todo en `CLAUDE.md`:** es más simple, pero crece sin control y se carga siempre.
- **Hooks en Bash:** no dependen de Node, pero cuesta analizar comandos con comillas y no pasan por el linter.
- **Solo reglas de permisos para proteger `main`:** no reconocen variantes como `git -C . push`.
- **Hooks de Git (Husky o similar):** actuarían también sobre las personas, pero hay que instalarlos en cada copia y la regla de GitHub ya cubre ese caso.
- **Bloquear si el hook falla (`"onFailure": "block"`):** protegería también cuando falte Node, pero entonces se bloquearía cualquier comando, incluido el que instala Node.

## Consecuencias

- Si falta Node, los hooks fallan y no bloquean nada. Quedan las reglas de permisos, que solo reconocen las formas habituales, y la barrera real, que está en GitHub.
- El hook de formato solo actúa cuando la IA usa sus herramientas de edición. Lo que escriba con comandos lo detecta `npm run check`.
