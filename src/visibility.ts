/**
 * El sitio pide a los buscadores que no lo muestren (decisión 0018). Para que aparezca, cambia
 * esto a `false`. La variable de entorno solo sirve para medir el SEO en local.
 */
export const HIDDEN_FROM_SEARCH = process.env['HIDDEN_FROM_SEARCH'] !== 'false';
