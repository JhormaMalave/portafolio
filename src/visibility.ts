/**
 * El sitio pide a los buscadores que no lo muestren (decisión 0018). Para que aparezca, cambia
 * esto a `false`. La variable de entorno solo sirve para medir el SEO en local:
 * `build:cloudflare` no publica si falta el aviso en alguna página (`test:hidden`).
 */
export const HIDDEN_FROM_SEARCH = process.env['HIDDEN_FROM_SEARCH'] !== 'false';
