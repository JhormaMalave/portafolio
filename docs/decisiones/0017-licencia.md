# 0017. MIT para el código, derechos reservados para el contenido

- **Estado:** Aceptada
- **Fecha:** 2027-01-01

## Contexto

El repositorio es público para que se pueda ver y estudiar. Sin licencia, nadie puede reutilizar nada. Pero los textos y el nombre del autor son personales y no tienen sentido en otro sitio.

## Decisión

- El código, el diseño, los dibujos, la tipografía Fósforo y la documentación llevan licencia [MIT](../../LICENSE).
- Quedan fuera, con todos los derechos reservados:
  - los textos de `src/content/`;
  - el nombre y los datos del autor;
  - el CV, `public/cv-*.pdf`;
  - las imágenes para compartir, `public/share-*.png`.
- El [README](../../README.md#licencia) explica el reparto, y un aviso en `src/content/` lo recuerda. `LICENSE` conserva el texto exacto de MIT para que GitHub lo reconozca.

## Alternativas

- **MIT para todo:** es más simple, pero permitiría copiar la trayectoria y los casos del autor.
- **Sin licencia:** protege todo, pero impide aprovechar lo que el repositorio quiere enseñar.
- **Una licencia aparte para la tipografía, como la OFL:** es la habitual para fuentes. No compensa tener dos licencias por una fuente pequeña.

## Consecuencias

- Quien reutilice el proyecto debe cambiar el contenido y conservar el aviso de copyright.
- El contenido nuevo va en `src/content/`, para que el reparto siga siendo claro.
