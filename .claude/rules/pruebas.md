---
paths:
  - 'tests/**'
  - '**/*.test.ts'
  - 'playwright.config.ts'
  - '.claude/hooks/**'
---

# Pruebas

- Prueba lo que nota quien visita el sitio, no detalles internos.
- Localiza elementos por su función y su texto (`getByRole`, `getByLabel`), no por clases CSS.
- Comprueba que la prueba falla cuando rompes lo que cubre. Si no falla, no sirve.
- No uses esperas fijas ni reintentos para ocultar una prueba inestable.
- No borres ni relajes una prueba para que pase. Si está mal, explica por qué en el PR.
- Las pruebas de navegador van en `tests/`; las demás (hooks, tipografía y contenido), junto a lo que prueban.
