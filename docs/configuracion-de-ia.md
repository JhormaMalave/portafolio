# Configuración de IA

Qué hace cada pieza, por qué existe y cómo se comprueba. Si una pieza deja de tener motivo, se retira.

## Contexto que lee la IA

| Pieza                                                                 | Se carga                                       | Motivo                                                                                                                                      |
| --------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [`CLAUDE.md`](../CLAUDE.md)                                           | En cada sesión                                 | Lo mínimo para no equivocarse de fase ni saltarse la aprobación del autor. El detalle está en `docs/`, para no repetirlo ni gastar contexto |
| [Regla de diseño](../.claude/rules/diseno.md)                         | Al trabajar con páginas, componentes o estilos | La IA tiende a diseños genéricos; la regla recuerda qué evitar y qué medir                                                                  |
| [Regla de contenido bilingüe](../.claude/rules/contenido-bilingue.md) | Al trabajar con textos                         | Evita traducciones a medias y datos inventados                                                                                              |
| [Regla de pruebas](../.claude/rules/pruebas.md)                       | Al trabajar con pruebas o hooks                | Evita pruebas que pasan sin comprobar nada                                                                                                  |

## Tareas repetidas

| Skill                                                            | Quién la inicia  | Motivo                                                                                             |
| ---------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------- |
| [`/iniciar-fase`](../.claude/skills/iniciar-fase/SKILL.md)       | Solo el autor    | Empezar una fase es una decisión suya. Asegura que se confirme el alcance antes de escribir código |
| [`/revision-visual`](../.claude/skills/revision-visual/SKILL.md) | El autor o la IA | Obliga a mirar el resultado en los dos tamaños y los dos modos, no solo a leer el código           |

La skill para agregar un proyecto llega en la fase 6, cuando exista el esquema de contenido.

## Límites

| Pieza                                                     | Motivo                                                                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Hook `proteger-main`](../.claude/hooks/proteger-main.ts) | Bloquea el push a `main`, también en formas que una regla de permisos no reconoce, como `git -C . push` |
| [Hook `formatear`](../.claude/hooks/formatear.ts)         | Da formato a cada archivo que la IA escribe, para que el diff solo muestre cambios con sentido          |
| Permisos que se conceden                                  | Las comprobaciones locales se ejecutan sin preguntar: si cuestan un clic, se hacen menos                |
| Permisos que se preguntan                                 | Push, PR, issues, comentarios e instalaciones: todo lo que sale de la máquina o añade dependencias      |
| Permisos que se niegan                                    | El push a `main` en su forma habitual y la lectura de archivos `.env`                                   |

Los permisos están en [`.claude/settings.json`](../.claude/settings.json).

**Ninguno de estos límites es una barrera de seguridad.** Un comando ofuscado puede evitarlos, y solo actúan sobre Claude Code. Quien impide de verdad cambiar `main` sin PR es la regla de GitHub.

## Cómo se comprueba

- `npm run test:hooks` prueba los hooks, tanto lo que deben bloquear como lo que deben permitir. Forma parte de `npm test`.
- Los permisos los aplica Claude Code, así que se comprueban en una sesión real, no con una prueba automática.

### Resultado en una sesión real (2026-12-30)

Los push se hicieron contra un repositorio vacío en una carpeta temporal.

| Pieza                               | Resultado                                                     |
| ----------------------------------- | ------------------------------------------------------------- |
| Hook `proteger-main`                | Bloqueó `git push … main` y `git -C . push … HEAD:main`       |
| Hook `formatear`                    | Dio formato a un archivo recién escrito                       |
| Reglas que niegan el push a `main`  | Negaron los cuatro comandos de prueba, que el hook deja pasar |
| Regla que pregunta antes de un push | Preguntó antes de subir otra rama                             |
| Regla que niega leer `.env`         | Negó la lectura                                               |
| Permiso para `npm run test:hooks`   | Se ejecutó sin preguntar                                      |

La primera versión, `Bash(git push * main)`, no actuó aunque la documentación indica que debería. Se cambió por `Bash(git push *main)`, que también niega ramas cuyo nombre termine en `main`.

Sin probar una a una: las reglas para PR, issues, comentarios e instalaciones, las de `.env.local` y `.env.production`, y los demás comandos concedidos.
