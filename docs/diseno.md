# Diseño

El motivo de cada elección está en la [decisión 0010](decisiones/0010-diseno-visual.md).

## Contraste medido

WCAG AA pide 4,5 para el texto y 3 para los bordes y el foco. Los valores salen de [`tokens.css`](../src/styles/tokens.css).

| Color sobre fondo         | Día  | Noche |
| ------------------------- | ---- | ----- |
| Texto sobre ventana       | 11,4 | 11,4  |
| Texto sobre papel         | 15,9 | 11,4  |
| Texto sobre fondo hundido | 9,1  | 9,4   |
| Texto suave sobre ventana | 6,3  | 7,7   |
| Texto suave sobre papel   | 8,8  | 7,7   |
| Enlace sobre papel        | 9,7  | 14,4  |
| Título de ventana         | 9,6  | 11,4  |
| Borde sobre ventana       | 10,0 | 4,4   |
| Foco sobre ventana        | 6,9  | 18,1  |
| Foco sobre el escritorio  | 3,2  | 16,9  |

El escritorio tiene una trama de dos colores: la tabla recoge el menos favorable.

La tabla no incluye las líneas de barrido de la noche, que oscurecen una de cada tres filas de píxeles. Las pruebas miden el contraste de cada texto visible en los dos modos.

## Recursos propios

- **Tipografía Fósforo:** [`font/glyphs.txt`](../font/glyphs.txt) contiene los dibujos y `npm run font` genera los archivos. Es obra propia de este proyecto y lleva licencia MIT ([decisión 0017](decisiones/0017-licencia.md)).
- **Dibujos:** [`src/components/drawings.ts`](../src/components/drawings.ts). Cada letra es un píxel con un color de las variables, así que cambian con el modo.
- **Icono:** [`public/favicon.svg`](../public/favicon.svg), dibujado a mano con los colores de día.
- **Imagen para compartir:** `npm run share` la genera a partir de la portada, en los dos idiomas.
