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
