---
paths:
  - 'src/**/*.astro'
  - 'src/**/*.ts'
  - 'src/**/*.tsx'
  - 'src/**/*.md'
  - 'src/**/*.mdx'
  - 'src/**/*.json'
  - 'src/**/*.yaml'
---

# Contenido bilingüe

- Desde la fase 5, que define las direcciones por idioma, todo texto visible existe en español y en inglés en el mismo cambio. Antes, basta con el español. Eso incluye títulos de página, textos alternativos y etiquetas para lectores de pantalla.
- No traduzcas palabra por palabra: cada versión debe sonar natural en su idioma.
- Los nombres de proyectos y tecnologías no se traducen.
- Escribe para un reclutador que no programa: frases cortas y sin siglas sin explicar.
- Evita frases hechas como «apasionado por la tecnología» o «soluciones innovadoras».
- Los datos sobre el autor salen de él. Si falta uno, pregúntaselo; no lo rellenes.
- Los textos de la interfaz y las direcciones van en `src/i18n/languages.ts`; el contenido, en `src/content/`. Ambos exigen los dos idiomas.
- Los casos de empresas no nombran a la empresa ni al cliente.
- Marca el contenido de ejemplo con «[EJEMPLO]», o «[SAMPLE]» en inglés, para poder buscarlo y retirarlo.
