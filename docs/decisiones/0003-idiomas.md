# 0003. Español e inglés, con traducción obligatoria

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

El sitio se dirige a reclutadores y líderes técnicos que pueden leer en español o en inglés. Un sitio traducido a medias da peor impresión que uno en un solo idioma.

## Decisión

- El sitio se publica completo en español y en inglés.
- El build falla si falta una traducción.
- Cada idioma tiene su propia dirección, para poder compartirla y para que los buscadores la encuentren.
- La documentación del repositorio, los issues y los PR se escriben en español.

## Alternativas

- **Solo español o solo inglés:** menos trabajo, pero deja fuera a parte del público.
- **Cambiar los textos con JavaScript en la misma dirección:** impide enlazar a un idioma y perjudica al posicionamiento.
- **Traducción automática en el navegador:** no permite cuidar el tono ni garantizar la calidad.

## Consecuencias

- Cada texto nuevo cuesta el doble.
- Un líder técnico que no lea español verá el sitio en inglés, pero no los documentos del repositorio.
- Queda para la fase 5 decidir la forma de las direcciones y el idioma por defecto.
