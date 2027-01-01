// Regla propia: los nombres del código van en inglés. Los comentarios y los textos, no.
// Busca palabras frecuentes en español dentro de cada nombre (`leerPerfil` son «leer» y «perfil»).
const SPANISH = new Set(
  `abajo abrir acepta actuales actualizar agregar aguda ahora alfa alinear alternativa alternativas
  alto altura anadidas analizar ancho anchos animaciones animar anterior antes aporte archivo
  archivos arriba avances bajo barra bilingue bloque borrador borrar boton buscar cabecera cada
  caja cajas cambiar cambio cambios camino campo candidato cantidad caracter cargadas cargar
  cargo carpeta caso casos cerrar ciudad clase clave codigo codigos colores comando compilar
  completo comprimidas comprimido comprobar compuestos conocidos conservar contacto contactos
  contenido contorno contornos contrasta contraste copia correo crear cuenta datos debe derecha
  desbordar descargar desconocidos descripcion desde desfase desplazamiento despues destino
  destinos detalle detras dia dibujo dibujos dieresis direccion directorio documento donde duda
  ejecutar elegir elemento empleo empleos empresa empresas encontrar engrosar enlace enlaces
  entrada entradas enviar errores escala escribir escritorio esperado estado estilo estructura
  etiqueta etiquetas existe experiencia explorar fallar fallos falta faltan familia fecha fijos
  fila filas fin finales fondo formatear formato frase frases fuente fuentes funcion futuro
  glifo glifos gruesos guardada guardado guardar hacer hacia hasta hora hoy idioma idiomas
  iguales indice inexistente ingles inicio interno internos lados largo lectura leer leido
  lengua letra letras limite limpia linea lineas lista llave localizador lugar luz maquina mas
  mayuscula mensaje mensajes mes modalidad modo modos mostrar motivo mover movil negrita nivel
  noche nombre nombres nueva nuevo numero observador obtener oculto ocupado opcion opciones
  orden ordenes otra otro padre pagina paginas palabra palabras pantalla parada paradas pares
  parte partes paso pasos pendientes perfil periodo pintar planos posicion posicionales potencia
  prefijo prefijos presentacion primero problema programa propias propio protegida proyecto
  proyectos prueba pruebas puede punto puntos quitar raiz rama recorrido referencia referencias
  registro registros remota reportes repositorio respuesta resto resultado resultados resumen
  rotular ruta rutas salida saltar salto segmentos separador sigue siguiente sincronizar sistema
  sitio sobre subcomando suma sumas sustituir tablas tabuladores tamano tapadas tapado tapar
  tecnica texto textos tiene tildes tipo titulo todas todos trabajo traducir tramo tramos tras
  trayectoria trazos ultimo usuario vacio valido valor valores veces ventana ventanas virgulilla
  vista visto vistos volver zona`.split(/\s+/),
);

/** `URLPagina2` son «url» y «pagina». Las tildes se quitan, y todo lo que no es letra separa. */
const words = (name) =>
  name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/([a-z])([A-Z])|([A-Z])([A-Z][a-z])/g, '$1$3 $2$4')
    .toLowerCase()
    .split(/[^a-z]+/);

export default {
  meta: {
    type: 'suggestion',
    messages: {
      spanish: '«{{name}}» tiene un nombre en español («{{word}}»). El código se nombra en inglés.',
    },
    schema: [],
  },
  create: (context) => ({
    'Identifier, JSXIdentifier, PrivateIdentifier'(node) {
      const word = words(node.name).find((candidate) => SPANISH.has(candidate));
      if (word) context.report({ node, messageId: 'spanish', data: { name: node.name, word } });
    },
  }),
};
