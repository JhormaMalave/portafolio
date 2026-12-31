---
name: agregar-proyecto
description: Añade un proyecto al portafolio con sus textos en español e inglés. Úsala cuando el autor quiera incluir un proyecto o un caso nuevo.
argument-hint: '[nombre del proyecto]'
---

# Agregar un proyecto

Proyecto: $ARGUMENTS

## 1. Preguntar

Pide al autor lo que falte. No rellenes huecos: si no lo sabe, no se escribe.

- Qué problema había y a quién afectaba.
- Qué hizo él, separado de lo que hizo el equipo.
- Qué cambió después. Una cifra solo vale si es real y se puede publicar.
- Con qué tecnologías.
- Si se puede enlazar.
- **Si hay confidencialidad.** Ante la duda, no nombres a la empresa ni al cliente, ni cuentes fallos o detalles internos suyos. Avisa si se puede deducir de quién se trata.

## 2. Escribir

Crea `src/contenido/proyectos/nombre-corto.yaml` con los campos de `src/contenido/esquema.ts`, tomando como modelo otro archivo de la carpeta. El nombre del archivo es público: que tampoco identifique a nadie.

- `orden`: el siguiente número libre.
- `estado: borrador` hasta que el autor confirme los textos.
- Sigue `.claude/rules/contenido-bilingue.md`. El inglés no es una traducción literal.

## 3. Comprobar

1. `npm run build`: falla si falta un campo o una traducción.
2. `npm run check` y `npm test`.

## 4. Confirmar

Enseña al autor los dos idiomas, uno al lado del otro, y señala qué frase sale de cada dato que dio. Cuando confirme que todo es cierto y publicable, cambia a `estado: confirmado`.
