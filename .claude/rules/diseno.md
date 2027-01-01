---
paths:
  - 'src/**/*.astro'
  - 'src/**/*.css'
  - 'src/**/*.tsx'
---

# Diseño

- El mismo HTML sirve para el día y la noche. Si un modo necesita otra estructura, el diseño está mal planteado.
- Usa variables CSS para colores, biseles y tipografías. No escribas colores sueltos en los componentes.
- Todo se maneja con un clic o con teclado. Nada exige escribir comandos, arrastrar ni hacer doble clic.
- El foco siempre se ve. Un botón debe reconocerse sin depender solo del bisel.
- El texto cumple el contraste WCAG AA en los dos modos. Mídelo, no lo estimes.
- Con `prefers-reduced-motion` no hay animaciones.
- La letra pixelada es solo para títulos y detalles.
- En móvil hay una sola columna.
- No uses degradados morados, tarjetas de cristal, un héroe centrado con dos botones, tres tarjetas con iconos ni emojis como iconos.
- No uses recursos de Microsoft. Los iconos y dibujos son propios.
- React solo se usa donde haya interacción que lo justifique (decisión 0002). Hoy, solo en la terminal (decisión 0016).
- Un `<script is:inline>` empieza con `// @ts-check`. Sin esa línea, `npm run check` no detecta en él ni una función inexistente.
