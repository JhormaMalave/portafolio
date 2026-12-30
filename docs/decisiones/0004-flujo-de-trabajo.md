# 0004. Un issue, un PR y un commit por fase

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

El repositorio es público y forma parte del portafolio. Quien lo visite debe poder seguir el trabajo fase a fase.

## Decisión

- Cada fase tiene un issue, una rama `fase-N-tema` y un PR con «Closes #N».
- GitHub solo permite integrar con squash, así que cada fase deja un commit en `main`.
- Una regla de GitHub impide cambiar `main` sin PR. Desde la fase 1 exige también que la CI pase.
- Los hooks y permisos locales de la fase 2 son un primer aviso; la barrera real es la regla de GitHub.
- Los commits usan el correo `noreply` de GitHub para no publicar el personal.

## Alternativas

- **Merge normal:** conserva todos los commits intermedios, pero ensucia la historia de `main`.
- **Rebase:** deja una historia lineal, aunque con varios commits por fase.
- **Trabajar directamente en `main`:** es más rápido, pero no deja rastro de la revisión.

## Consecuencias

- Hay una excepción: el commit de arranque. Un PR necesita que `main` ya exista.
- Los commits intermedios se consultan en cada PR.
- GitHub no permite aprobar un PR propio, así que la regla no exige aprobaciones. La aprobación del autor es la propia integración.
