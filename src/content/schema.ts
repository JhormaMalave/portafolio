// Qué debe tener cada contenido. Astro lo comprueba al compilar: si falta un campo o una
// traducción, el sitio no se publica.
import { z } from 'astro/zod';

const text = z.string().trim().min(1, 'No puede estar vacío');

/** Un texto en los dos idiomas. */
const bilingual = z.strictObject({ es: text, en: text });

/** Una frase completa: si los dos idiomas son iguales, falta traducirla. */
const phrase = bilingual.refine(
  ({ es, en }) => es !== en,
  'Los dos idiomas tienen el mismo texto: falta traducirlo',
);

const timeZone = z.string().refine((value) => {
  try {
    return Boolean(new Intl.DateTimeFormat('es', { timeZone: value }));
  } catch {
    return false;
  }
}, 'No es una zona horaria conocida');

const month = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, 'Usa el formato AAAA-MM');

export const project = z.strictObject({
  order: z.number().int().positive(),
  /** `draft` muestra una etiqueta visible hasta que el autor confirma los datos. */
  status: z.enum(['draft', 'confirmed']),
  title: phrase,
  summary: phrase,
  problem: phrase,
  contribution: phrase,
  result: phrase,
  /** Puede ser igual en los dos idiomas, porque los nombres de tecnologías no se traducen. */
  stack: bilingual,
  /** Cada proyecto dice adónde lleva su enlace: así no hay dos con el mismo nombre. */
  link: z.strictObject({ url: z.url({ protocol: /^https$/ }), text: phrase }).optional(),
});

export const job = z
  .strictObject({
    company: text,
    role: phrase,
    location: phrase,
    start: month,
    /** Sin fecha de fin, es el empleo actual. */
    end: month.optional(),
    /** Tecnologías principales. Como el cargo, solo se usa en el CV. */
    stack: bilingual.optional(),
  })
  .refine(({ start, end }) => !end || start <= end, 'La fecha de fin es anterior a la de inicio');

const year = z.number().int().min(2000).max(2100);

const pdf = z.string().regex(/^\/[\w-]+\.pdf$/, 'Usa la ruta de un PDF de public/');

export const profile = z.strictObject({
  name: text,
  role: phrase,
  description: phrase,
  bio: phrase,
  experience: phrase,
  workMode: phrase,
  city: text,
  country: text,
  timeZone,
  email: z.email(),
  github: z.url({ protocol: /^https$/ }),
  linkedin: z.url({ protocol: /^https$/, hostname: /(^|\.)linkedin\.com$/ }).optional(),
  /** Ruta de cada PDF dentro de `public/`. Mientras falte, el sitio no lo ofrece. */
  cv: z.strictObject({ es: pdf, en: pdf }).optional(),
});

export const cv = z.strictObject({
  /** Con prefijo internacional. Solo sale en el PDF. */
  phone: z.string().regex(/^\+\d[\d ]{7,}\d$/, 'Usa el formato internacional: +58 …'),
  summary: phrase,
  skills: z.array(z.strictObject({ name: bilingual, items: phrase })).min(1),
  featured: z
    .array(
      z.strictObject({
        title: phrase,
        points: z.array(phrase).min(1),
        stack: bilingual,
        link: z.url({ protocol: /^https$/ }).optional(),
      }),
    )
    .min(1),
  /** También salen en la página de proyectos. */
  earlier: z.array(z.strictObject({ title: phrase, text: phrase, stack: bilingual })).min(1),
  education: z
    .array(
      z
        .strictObject({ title: phrase, school: phrase, start: year, end: year })
        .refine(({ start, end }) => start <= end, 'El año de fin es anterior al de inicio'),
    )
    .min(1),
  languages: phrase,
});

export const work = z.strictObject({
  intro: phrase,
  steps: z
    .array(
      z.strictObject({
        title: phrase,
        text: phrase,
        evidence: phrase,
        link: z.url({ protocol: /^https$/ }),
      }),
    )
    .min(1),
});

export type Bilingual = z.infer<typeof bilingual>;
