// Validación (zod) del formulario de contacto de /contact. Se ejecuta en el servidor (app/contact/acciones.ts).
import { z } from 'zod';

const texto = (max: number) => z.string().trim().max(max, `Trop long (${max} caractères maximum).`);

export const esquemaContacto = z.object({
  nombre: texto(120).min(1, 'Indiquez votre nom.'),
  email: z.string().trim().max(200).pipe(z.email('Indiquez une adresse email valide.')),
  telefono: texto(40).optional().transform((v) => v || undefined),
  empresa: texto(160).optional().transform((v) => v || undefined),
  mensaje: texto(4000).min(5, 'Écrivez votre message (5 caractères minimum).'),
  privacidad: z.literal(true, { error: 'Acceptez la politique de confidentialité pour envoyer votre message.' }),
});

export type DatosContacto = z.infer<typeof esquemaContacto>;
