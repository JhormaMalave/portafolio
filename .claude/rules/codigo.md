---
paths:
  - '**/*.ts'
  - '**/*.js'
  - '**/*.astro'
  - '**/*.tsx'
  - '**/*.css'
  - 'src/content/**/*.yaml'
---

# Código

- **Los nombres van en inglés:** variables, funciones, tipos, propiedades, clases y variables CSS, atributos `data-`, campos YAML, archivos y carpetas de código.
- **Siguen en español** los comentarios, los mensajes de error, los títulos de las pruebas, la documentación, los commits y los PR.
- Las direcciones públicas no cambian: `/proyectos/` y `/proyectos/#reportes` son parte del sitio, no del código.
- Usa nombres completos y normales: `readProfile`, no `rdProf`. Un comentario explica el porqué, no traduce el nombre.
- El linter detecta las palabras españolas más comunes en los nombres (`eslint-english-names.js`). No mira CSS, YAML, nombres de archivo ni claves entre comillas (`dataset['modo']`): ahí depende de ti. Si se le escapa una, añádela a su lista.
