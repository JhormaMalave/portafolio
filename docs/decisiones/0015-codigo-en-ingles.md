# 0015. Nombres del código en inglés

- **Estado:** Aceptada
- **Fecha:** 2026-12-31

## Contexto

La IA nombró en español las variables, las funciones y los archivos, porque la documentación y la conversación eran en español. El autor prefiere el código en inglés, que es lo habitual en los equipos y encaja con las palabras de TypeScript y de las librerías.

## Decisión

- Los nombres del código van en inglés, incluidos los campos del contenido, las clases CSS y los archivos.
- Los comentarios, los mensajes, los títulos de las pruebas y la documentación siguen en español.
- Las direcciones públicas y los identificadores de los casos no cambian.
- Una regla propia del linter rechaza las palabras españolas más comunes en los nombres. Así no depende de que una sesión de IA lo recuerde.

## Alternativas

- **Todo en inglés, también comentarios y documentación:** llegaría a más gente, pero el autor trabaja y decide en español. La [decisión 0003](0003-idiomas.md) ya lo valoró.
- **Solo una instrucción para la IA:** es más simple, pero nada avisa si no se cumple.
- **Cambiar los nombres poco a poco:** evita un cambio grande, a cambio de meses con el código en dos idiomas.

## Consecuencias

- Es un cambio grande sin efecto visible. Se comprobó comparando el texto y la posición de cada elemento con el sitio publicado.
- La lista de palabras no es completa. Se amplía cuando se escapa una. Tampoco incluye las que también existen en inglés, como `actual` o `principal`.
- La regla no mira CSS, YAML, nombres de archivo ni claves entre comillas.
- Cambian las anclas del contenido y de las ventanas, como `#contenido` o `#contacto`. El sitio no enlazaba a las de las ventanas. Las de los casos se conservan.
- El modo elegido por quien ya visitó el sitio se olvida una vez, porque cambia el nombre con el que se guarda.
- Las decisiones anteriores muestran las rutas de archivo actuales, para que sus enlaces funcionen.
