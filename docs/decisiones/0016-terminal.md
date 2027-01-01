# 0016. Terminal con React, en su propia página

- **Estado:** Aceptada
- **Fecha:** 2026-12-31

## Contexto

La terminal es un extra para quien quiera curiosear. No puede ser necesaria para entender el sitio, ni hacer más lentas las demás páginas. La [decisión 0002](0002-tailwind-y-react.md) reservó React para ella.

## Decisión

- Tiene su propia página, `/terminal/` y `/en/terminal/`. Se llega desde un enlace de la portada; no ocupa sitio en el menú.
- Solo repite lo que ya está en las páginas del menú. Una prueba ejecuta los comandos y busca cada respuesta en esas páginas.
- Los comandos más útiles son también botones, y cada proyecto de la lista es un enlace: nadie tiene que escribir.
- Se entienden en los dos idiomas, sin importar mayúsculas ni tildes, y responden en el idioma de la página.
- La lógica está en `src/terminal/commands.ts`, sin React ni navegador. El componente solo dibuja y recoge lo que se escribe.
- La pantalla es una región `log`, que los lectores de pantalla anuncian al recibir texto. El tabulador nunca se queda atrapado.

## Alternativas

- **Una ventana dentro de la portada:** se vería más, pero cargaría React en la página más importante.
- **Sin React:** bastaría un script y pesaría mucho menos. Se eligió React porque es la herramienta habitual del autor y el gasto queda en una página que se abre a propósito.
- **Una librería de terminal, como xterm.js:** imita una terminal real, con más peso y peor lectura para un lector de pantalla.
- **Autocompletar con el tabulador:** es típico de una terminal, pero impediría salir de ella con el teclado.

## Consecuencias

- Esa página descarga unos 72 KB comprimidos de JavaScript. Las demás siguen sin descargar ningún archivo de JavaScript, y una prueba lo comprueba.
- La terminal aparece cuando ya funciona. Mientras carga, si falla la descarga o sin JavaScript, un aviso remite al menú.
- Un comando nuevo se añade en un solo archivo, y los tipos exigen su nombre y su descripción en los dos idiomas.
