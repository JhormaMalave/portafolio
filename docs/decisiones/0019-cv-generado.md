# 0019. El CV se genera desde el contenido del sitio

- **Estado:** Aceptada
- **Fecha:** 2027-01-01

## Contexto

El sitio ofrece un CV en PDF, que deben leer bien tanto las personas como los programas. Si se escribe aparte, acaba diciendo algo distinto que la web.

## Decisión

- `npm run cv` genera un PDF por idioma en `public/`, a partir de `src/content/`. Lo que solo está en el CV vive en `src/content/cv.yaml`.
- El diseño es sobrio: una columna, texto seleccionable, títulos habituales y ninguna tabla, imagen o icono. El aspecto retro se queda en la web.
- La experiencia dice empresa, fechas y tecnologías. Los proyectos van aparte y no dicen para quién se hicieron, por confidencialidad.
- Las habilidades son solo las que el autor domina hoy, no todas las que ha usado.
- Incluye un teléfono que el autor usa solo para trabajo, y no su dirección. El teléfono no sale en la web, para que lo encuentre quien abre el CV y no quien solo pasa por la página. En el repositorio sí se ve.
- La página de proyectos muestra también los trabajos anteriores, en una lista corta.
- La página que se imprime solo existe al generar el PDF. Cloudflare no publica si la encuentra.

## Alternativas

- **Editarlo en un procesador de textos:** es más cómodo para retoques, pero duplica los datos y no se valida.
- **Generarlo en cada publicación:** siempre estaría al día, pero Cloudflare tendría que instalar un navegador.
- **Un CV con el diseño de la web:** es más vistoso, y los programas lo leen peor.

## Consecuencias

- Si cambia el contenido, hay que repetir `npm run cv`. Nada avisa si se olvida.
- Separar proyectos y empresas protege la confidencialidad, a cambio de una experiencia menos detallada.
