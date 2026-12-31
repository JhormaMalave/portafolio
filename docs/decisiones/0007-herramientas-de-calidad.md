# 0007. Herramientas de calidad y bloqueo en CI

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

Gran parte del código lo escribe la IA, así que los errores deben detectarse sin depender de que alguien los vea. Las mismas comprobaciones tienen que servir en local y en GitHub.

## Decisión

- **Dependencias:** npm, con las versiones fijadas en `package-lock.json` y Node fijado en `.nvmrc`.
- **Linter y formato:** ESLint y Prettier, con sus complementos para Astro.
- **Tipos:** `astro check` con la configuración `strictest` de Astro. Usa TypeScript 6 porque `@astrojs/check` y `typescript-eslint` todavía no admiten la 7.
- **Pruebas:** Playwright con Chromium sobre el sitio compilado, en los dos tamaños de referencia y sin reintentos.
- **CI:** GitHub Actions ejecuta «Calidad» y «Pruebas» en cada PR, con permisos de solo lectura y las acciones fijadas por commit.

## Alternativas

- **Biome:** una sola herramienta y más rápida, pero ESLint y Prettier tienen complementos específicos para `.astro`.
- **pnpm:** instala más rápido, pero obliga a añadir otra herramienta.
- **Probar en varios navegadores:** cubre más, a cambio de una CI más lenta. Se puede añadir cuando haya interacción que probar.
- **Reglas de accesibilidad en ESLint:** `eslint-plugin-jsx-a11y` todavía no admite ESLint 10. La accesibilidad se comprueba más adelante en el navegador.

## Consecuencias

- Las pruebas arrancan la vista previa con `--ignore-lock`. Sin esa opción, Astro la pasa a segundo plano cuando lo ejecuta un agente de IA y Playwright cree que se ha caído.
- `npm audit` da cinco avisos, todos por `svgo`, que se instala con Astro. Solo se ejecuta si se activa `experimental.svgOptimizer`, y aquí no lo está. El arreglo que propone npm es volver a Astro 5, así que se espera a una versión corregida. Antes de activar esa opción hay que revisar este punto.
