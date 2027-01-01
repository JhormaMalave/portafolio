# Configuración de IA

Qué hace cada pieza, por qué existe y cómo se comprueba. Si una pieza deja de tener motivo, se retira.

## Contexto que lee la IA

| Pieza                                                                 | Se carga                                       | Motivo                                                                                                                                      |
| --------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [`CLAUDE.md`](../CLAUDE.md)                                           | En cada sesión                                 | Lo mínimo para no equivocarse de fase ni saltarse la aprobación del autor. El detalle está en `docs/`, para no repetirlo ni gastar contexto |
| [Regla de diseño](../.claude/rules/diseno.md)                         | Al trabajar con páginas, componentes o estilos | La IA tiende a diseños genéricos; la regla recuerda qué evitar y qué medir                                                                  |
| [Regla de contenido bilingüe](../.claude/rules/contenido-bilingue.md) | Al trabajar con textos                         | Evita traducciones a medias y datos inventados                                                                                              |
| [Regla de pruebas](../.claude/rules/pruebas.md)                       | Al trabajar con pruebas o hooks                | Evita pruebas que pasan sin comprobar nada                                                                                                  |
| [Regla de código](../.claude/rules/codigo.md)                         | Al trabajar con código, estilos o contenido    | La IA nombraba en español por contagio de la conversación. El linter comprueba parte de la regla                                            |

## Tareas repetidas

| Skill                                                              | Quién la inicia  | Motivo                                                                                                      |
| ------------------------------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------- |
| [`/iniciar-fase`](../.claude/skills/iniciar-fase/SKILL.md)         | Solo el autor    | Empezar una fase es una decisión suya. Asegura que se confirme el alcance antes de escribir código          |
| [`/revision-visual`](../.claude/skills/revision-visual/SKILL.md)   | El autor o la IA | Obliga a mirar el resultado en los dos tamaños y los dos modos, no solo a leer el código                    |
| [`/agregar-proyecto`](../.claude/skills/agregar-proyecto/SKILL.md) | El autor o la IA | Obliga a preguntar los hechos y la confidencialidad antes de escribir, y a que el autor confirme los textos |

## Límites

| Pieza                                                   | Motivo                                                                                                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Hook `protect-main`](../.claude/hooks/protect-main.ts) | Bloquea el push a `main`, también en formas que una regla de permisos no reconoce, como `git -C . push`. Si no puede saber a qué rama va, lo bloquea y pide escribirla                     |
| [Hook `format`](../.claude/hooks/format.ts)             | Da formato a cada archivo que la IA escribe con sus herramientas de edición, también en las copias de trabajo de otras sesiones                                                            |
| Permisos que se conceden                                | Las comprobaciones locales se ejecutan sin preguntar: si cuestan un clic, se hacen menos                                                                                                   |
| Permisos que se preguntan                               | Push, `gh api`, instalar o actualizar dependencias y los comandos de `gh` que cambian PR, issues, versiones o el repositorio. No es una lista completa de lo que puede salir de la máquina |
| Permisos que se niegan                                  | El push a `main` en sus formas habituales y la lectura de los archivos `.env` que Astro carga                                                                                              |

Los permisos están en [`.claude/settings.json`](../.claude/settings.json).

**Ninguno de estos límites es una barrera de seguridad.** Un comando ofuscado puede evitarlos, y solo actúan sobre Claude Code. Quien impide de verdad cambiar `main` sin PR es la regla de GitHub.

## Cómo se comprueba

- `npm run test:hooks` prueba los hooks, tanto lo que deben bloquear como lo que deben permitir. Forma parte de `npm test`.
- Los permisos los aplica Claude Code, así que se comprueban en una sesión real, no con una prueba automática.

### Resultado en una sesión real (2026-12-30)

Los push se hicieron contra `REMOTO`, un repositorio vacío en una carpeta temporal.

| Pieza                              | Comando                                             | Resultado                     |
| ---------------------------------- | --------------------------------------------------- | ----------------------------- |
| Hook `protect-main`                | `git push REMOTO main`                              | Bloqueado                     |
| Hook `protect-main`                | `git -C . push REMOTO HEAD:main`                    | Bloqueado                     |
| Regla `git push *main`             | `git push REMOTO HEAD:refs/heads/prueba -o main`    | Negado                        |
| Regla `git push *main`             | `git push REMOTO HEAD:refs/heads/prueba -o x:main`  | Negado                        |
| Regla `git push * main *`          | `git push REMOTO -o main HEAD:refs/heads/prueba`    | Negado                        |
| Regla `git push *refs/heads/main*` | `git push REMOTO HEAD:refs/heads/main-prueba`       | Negado                        |
| Hook `protect-main`                | `git push REMOTO $(git branch --show-current)`      | Bloqueado: no se sabe la rama |
| Hook `protect-main`                | `echo "git push origin main"`                       | Permitido: solo es un texto   |
| Hook `format`                      | Archivo escrito en una copia de trabajo             | Con formato                   |
| Regla que pregunta                 | `git push REMOTO HEAD:refs/heads/prueba`            | Preguntó                      |
| Reglas que preguntan               | Los otros 18 comandos de `gh` y `npm`, con `--help` | Preguntaron                   |
| Reglas de lectura                  | Los seis archivos `.env` de la lista                | Negadas                       |
| Permisos concedidos                | Los ocho comandos de `npm`                          | Sin preguntar                 |

Los cuatro comandos de las reglas no suben a `main`: por eso el hook los deja pasar y permiten probar cada regla por separado.

La primera versión, `Bash(git push * main)`, no actuó aunque la documentación indica que debería. Se cambió por `Bash(git push *main)`, que también niega ramas cuyo nombre termine en `main`.

Claude no ve las preguntas de permiso, así que esos resultados los confirmó el autor.
