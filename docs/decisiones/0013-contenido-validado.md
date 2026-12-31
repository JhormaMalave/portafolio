# 0013. Contenido en archivos validados, con los dos idiomas juntos

- **Estado:** Aceptada
- **Fecha:** 2026-12-31

## Contexto

La [decisión 0003](0003-idiomas.md) exige que el sitio no se publique si falta una traducción. Además, los textos sobre el autor deben poder revisarse sin leer código.

## Decisión

- El contenido vive en archivos YAML, en `src/contenido/`: proyectos, trayectoria, perfil y forma de trabajar.
- Cada texto lleva el español y el inglés juntos, en el mismo campo.
- Un esquema define los campos obligatorios. Si falta uno, sobra otro o una frase es igual en los dos idiomas, la compilación falla.
- Cada proyecto separa el problema, el aporte del autor y el resultado.
- Un proyecto en `borrador` se ve con una etiqueta hasta que el autor confirma que los datos son ciertos. Las pruebas rechazan un borrador, así que no llega a `main`.
- Los textos de la interfaz siguen en `src/i18n/idiomas.ts`, donde los tipos ya exigen los dos idiomas.

## Alternativas

- **Un archivo por idioma:** es lo habitual, pero se puede olvidar uno y hace falta una comprobación propia para detectarlo.
- **Markdown:** es mejor para textos largos. Aquí son frases cortas con campos fijos.
- **Un gestor de contenidos:** permite editar sin tocar el repositorio, a cambio de otra cuenta y otra dependencia para muy pocos textos.

## Consecuencias

- El esquema comprueba que haya traducción, no que sea buena. Eso lo revisa una persona.
- El campo `tecnica` puede ser igual en los dos idiomas, porque «Ruby» no se traduce. Ahí no se detecta una traducción olvidada.
- Lo que un esquema no ve, porque mira cada archivo por separado, está en `src/contenido/comprobar.ts`: archivos que Astro ignoraría, proyectos con el mismo orden, dos empleos actuales, fechas futuras y un CV que no existe. También detienen la compilación.
- Si un nombre o un título se escribiera igual en los dos idiomas, habría que permitirlo en el esquema.
- El historial de los textos es público, también el de los que se retiren.
