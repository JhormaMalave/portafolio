// Regla propia: los nombres del código van en inglés. Los comentarios y los textos, no.
// Busca palabras frecuentes en español dentro de cada nombre (`leerPerfil` son «leer» y «perfil»).
const SPANISH = new Set(
  `abrir ahora actual actualizar agregar alto ancho antes aporte archivo archivos arriba abajo barra borrar boton buscar cada
  caja cambiar cambio campo cantidad cargar carpeta casos cerrar clave codigo comando comprobar contenido contacto copia correo crear
  cuenta datos desde despues destino dia direccion dibujo ejecutar elegir elemento empleo empresa encontrar enlace entrada enviar
  escribir escritorio esperado estado estilo estructura etiqueta falta fecha fila filas fin fondo formato fuente funcion guardado
  guardar hacer hasta hora hoy idioma indice inicio largo leer lengua linea lineas lista llave lugar luz mas mensaje mes modo motivo mostrar movil
  mover nivel noche nombre nombres nueva nuevo numero obtener oculto ocupado opcion opciones orden otro padre pagina paginas palabra pantalla parte paso
  pasos perfil pintar primero principal proyecto proyectos prueba pruebas puede quitar raiz rama recorrido resultado resumen respuesta ruta rutas saltar salida
  siguiente sitio texto textos tiene tipo titulo todas todos trabajo traducir ultimo usuario vacio valido valor valores vista
  ventana ventanas veces volver zona`.split(/\s+/),
);

const words = (name) =>
  name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .split(/[\s_$]+/)
    .map((word) => word.toLowerCase());

export default {
  meta: {
    type: 'suggestion',
    messages: {
      spanish: '«{{name}}» tiene un nombre en español («{{word}}»). El código se nombra en inglés.',
    },
    schema: [],
  },
  create: (context) => ({
    'Identifier, JSXIdentifier'(node) {
      const word = words(node.name).find((candidate) => SPANISH.has(candidate));
      if (word) context.report({ node, messageId: 'spanish', data: { name: node.name, word } });
    },
  }),
};
