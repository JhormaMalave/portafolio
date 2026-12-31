// Qué debe tener cada contenido. Astro lo comprueba al compilar: si falta un campo o una
// traducción, el sitio no se publica.
import { z } from 'astro/zod';

const texto = z.string().trim().min(1, 'No puede estar vacío');

/** Un texto en los dos idiomas. */
const bilingue = z.strictObject({ es: texto, en: texto });

/** Una frase completa: si los dos idiomas son iguales, falta traducirla. */
const frase = bilingue.refine(
  ({ es, en }) => es !== en,
  'Los dos idiomas tienen el mismo texto: falta traducirlo',
);

const mes = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Usa el formato AAAA-MM');

export const proyecto = z.strictObject({
  orden: z.number().int().positive(),
  /** «borrador» muestra una etiqueta visible hasta que el autor confirma los datos. */
  estado: z.enum(['borrador', 'confirmado']),
  titulo: frase,
  resumen: frase,
  problema: frase,
  aporte: frase,
  resultado: frase,
  tecnica: bilingue,
  enlace: z.url({ protocol: /^https$/ }).optional(),
});

export const empleo = z
  .strictObject({
    empresa: texto,
    lugar: frase,
    desde: mes,
    /** Sin fecha de fin, es el empleo actual. */
    hasta: mes.optional(),
    tecnologias: z.array(texto).min(1),
  })
  .refine(
    ({ desde, hasta }) => !hasta || desde <= hasta,
    'La fecha de fin es anterior a la de inicio',
  );

export const perfil = z.strictObject({
  nombre: texto,
  cargo: frase,
  descripcion: frase,
  presentacion: frase,
  experiencia: frase,
  modalidad: frase,
  ciudad: texto,
  zonaHoraria: texto,
  correo: z.email(),
  github: z.url({ protocol: /^https$/ }),
  /** Ruta del PDF dentro de `public/`. Mientras falte, el sitio dice que está pendiente. */
  cv: z
    .string()
    .regex(/^\/[\w-]+\.pdf$/)
    .optional(),
});

export const trabajo = z.strictObject({
  entrada: frase,
  pasos: z
    .array(
      z.strictObject({
        titulo: frase,
        texto: frase,
        prueba: frase,
        enlace: z.url({ protocol: /^https$/ }),
      }),
    )
    .min(1),
});

export type Bilingue = z.infer<typeof bilingue>;
