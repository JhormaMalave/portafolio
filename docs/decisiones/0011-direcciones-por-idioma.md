# 0011. Español en la raíz e inglés en `/en/`

- **Estado:** Aceptada
- **Fecha:** 2026-12-31

## Contexto

La [decisión 0003](0003-idiomas.md) dejó pendientes la forma de las direcciones y el idioma por defecto.

## Decisión

- El español es el idioma por defecto y no lleva prefijo: `/proyectos/`.
- El inglés vive en `/en/`, con las direcciones traducidas: `/en/projects/`.
- El selector es un enlace a la misma página en el otro idioma.
- No se redirige según el idioma del navegador.
- Direcciones y textos de la interfaz están en [`src/i18n/languages.ts`](../../src/i18n/languages.ts). Los tipos exigen los dos idiomas.

## Alternativas

- **`/es/` y `/en/`:** es más simétrico, pero la portada tendría que redirigir.
- **Redirigir según el navegador:** acierta a menudo, pero quien abre un enlace compartido puede acabar en otra página que quien lo envió.
- **Las mismas palabras en los dos idiomas (`/en/proyectos/`):** ahorra la tabla de direcciones, a cambio de enlaces raros en inglés.

## Consecuencias

- Añadir un tercer idioma no cambia las direcciones existentes.
- Una página nueva debe añadirse a la tabla, y se genera en los dos idiomas a la vez.
- Los nombres de las direcciones son públicos: cambiarlos más adelante rompería enlaces compartidos.
