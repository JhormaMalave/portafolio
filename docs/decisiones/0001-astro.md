# 0001. Astro en lugar de Next.js o React con Vite

- **Estado:** Aceptada
- **Fecha:** 2026-12-30

## Contexto

El sitio es casi todo contenido: pocas páginas, dos idiomas y muy poca interacción. Debe cargar rápido, posicionar bien y fallar al compilar si falta una traducción.

## Decisión

Usar Astro con TypeScript estricto y generar un sitio estático.

- Genera HTML y no envía JavaScript al navegador salvo que se pida.
- Permite añadir React en un componente concreto sin convertir todo el sitio en una aplicación.
- Valida los campos de cada contenido contra un esquema al compilar. Es la base de la fase 6, aunque detectar una traducción ausente puede exigir una comprobación propia, según cómo se organicen los archivos.
- Incluye rutas por idioma.

## Alternativas

| Opción         | A favor                                                 | Por qué no                                                                                                                        |
| -------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Next.js        | Muy demandado; también puede exportar un sitio estático | Envía React al navegador aunque la página no tenga interacción. Sus ventajas de servidor aquí no se usan                          |
| React con Vite | Es lo que el autor ya conoce                            | Parte de una página vacía que se rellena en el navegador. Prerenderizado, rutas, idiomas y validación habría que añadirlos aparte |

## Consecuencias

- El autor tiene que aprender la sintaxis de Astro.
- El sitio no demuestra por sí solo experiencia con React; eso corresponde a los proyectos.
- Si algún día hiciera falta lógica de servidor, Astro la admite con un adaptador. Habría que revisar la salida estática, no la elección de Astro.
- El build de Astro no comprueba los tipos, así que la fase 1 debe hacerlo aparte.
