# 0014. Cuatro páginas, y nada que todavía no exista

- **Estado:** Aceptada
- **Fecha:** 2026-12-31

## Contexto

El prototipo mostraba todo en una página. Las definitivas deben servir a quien solo tiene un minuto y a quien quiere comprobar los detalles.

## Decisión

- **Inicio:** quién es el autor, qué hace, cómo contactarlo y su trayectoria. Enlaza a los proyectos, pero no los resume.
- **Proyectos:** todos los casos en una sola página, con un índice que lleva a cada uno.
- **Cómo trabajo:** cuatro pasos, cada uno con un enlace a su prueba en este repositorio.
- **Contacto:** correo, CV, LinkedIn y GitHub.
- **Lo que falta no se anuncia.** Mientras no haya CV, no aparece en el menú ni en Contacto. Al añadir los PDF y sus rutas en `src/content/profile.yaml`, aparece en los dos sitios ([decisión 0019](0019-cv-generado.md)).
- **La página de error lleva los dos idiomas,** porque se sirve en cualquier dirección que no exista y no se sabe cuál lee quien llega.
- El prototipo se retira: estas páginas lo sustituyen.

## Alternativas

- **Una página por proyecto:** facilita compartir uno solo, pero los textos son cortos y obligaría a navegar más. Mientras tanto, cada caso tiene su propio enlace (`/proyectos/#reportes`).
- **Una sola página con todo:** es menos trabajo, pero mezcla lo que busca cada tipo de lector.
- **Mostrar el CV como «próximamente»:** no ayuda a nadie y da sensación de sitio a medias.

## Consecuencias

- Si los casos crecen, habrá que darles página propia. Los enlaces con `#` dejarían de llevar al caso.
- Las direcciones antiguas de `/prototipo/` dan error 404.
