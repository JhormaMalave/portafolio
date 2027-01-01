---
name: agregar-proyecto
description: Añade un proyecto al portafolio con sus textos en español e inglés. Úsala cuando el autor quiera incluir un proyecto o un caso nuevo.
argument-hint: '[nombre del proyecto]'
---

# Agregar un proyecto

Proyecto: $ARGUMENTS

## 1. Preguntar

Pide al autor lo que falte y no rellenes huecos. Si no conoce el resultado, escribe solo lo que sí consta, por ejemplo que el cambio se implementó. Si ni eso, deja el proyecto para más adelante: todos los campos son obligatorios.

- Qué problema había y a quién afectaba.
- Qué hizo él, separado de lo que hizo el equipo.
- Qué cambió después. Una cifra solo vale si es real y se puede publicar.
- Con qué tecnologías.
- Si se puede enlazar.
- **Si hay confidencialidad.** Un caso de empresa nunca nombra a la empresa ni al cliente, ni cuenta detalles internos. Avisa si se puede deducir de quién se trata.

## 2. Escribir

Crea `src/content/projects/nombre-corto.yaml` con los campos de `src/content/schema.ts`, tomando como modelo otro archivo de la carpeta. El nombre del archivo es público: que tampoco identifique a nadie.

- La extensión es `.yaml`, sin subcarpetas. Con otra, la compilación falla.
- `order`: el siguiente número libre.
- `stack`: los nombres de tecnologías no se traducen; lo demás, sí. El esquema no detecta si falta esa traducción.
- `status: draft` hasta que el autor confirme los textos. Un borrador se puede ver en local, pero `npm test` lo rechaza a propósito: no se publica nada sin confirmar.
- `link`, si lo hay, lleva su dirección y un texto propio que diga adónde lleva.
- Sigue `.claude/rules/contenido-bilingue.md`. El inglés no es una traducción literal.

## 3. Comprobar

1. `npm run build`: falla si falta un campo o una traducción.
2. `npm run check`.
3. `npm test`, cuando el autor haya confirmado los textos. Antes falla por la etiqueta de borrador.

## 4. Confirmar

Enseña al autor los dos idiomas, uno al lado del otro, y señala qué frase sale de cada dato que dio. Cuando confirme que todo es cierto y publicable, cambia a `status: confirmed`.

Si el proyecto también debe estar en el CV, añádelo a `featured` en `src/content/cv.yaml` y ejecuta `npm run cv`.
