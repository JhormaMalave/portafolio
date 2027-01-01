# Verificaciones pendientes

Comprobaciones que no se han podido hacer y cómo hacerlas. Cuando una se complete, se anota el resultado en el issue de su fase y se borra de aquí.

## Terminal con un lector de pantalla real (fase 8)

Las pruebas comprueban lo que recibiría un lector de pantalla, pero nadie la ha usado con uno.

1. En un Mac, abre `/terminal/` en Safari y activa VoiceOver con Cmd + F5.
2. Escribe `ayuda` y pulsa Intro. Debe leer la respuesta sin mover el foco.
3. Pulsa el botón `proyectos`. Debe leer la lista, y cada título debe anunciarse como enlace.
4. Recorre la página con el tabulador. Debe decir el nombre de cada control y poder salir de la terminal.

## Terminal en Safari, Firefox y un móvil (fase 8)

Las pruebas solo usan Chromium. Hay que escribir un comando, pulsar un botón y recorrer el historial en Safari y Firefox, y repetirlo en un móvil con su teclado en pantalla.

## Sitio completo a mano con teclado y lector de pantalla (fase 9)

axe y las pruebas no encuentran fallos, pero una herramienta automática no los detecta todos.

1. Con VoiceOver activado en Safari, recorre cada página del menú en español y una en inglés. Los encabezados deben contar la página en orden, y el inglés debe sonar en inglés.
2. Sin ratón, entra en un proyecto, cambia el idioma y cambia el modo. El foco debe verse siempre.

## Imagen al compartir (fase 9)

Después de publicar, pega el enlace del sitio en un chat contigo mismo. Debe aparecer la imagen con el nombre y la descripción. La imagen se guarda un tiempo en cada aplicación, así que un cambio puede tardar en verse.
