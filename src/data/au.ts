
/**
 * USUARIOS AUTORIZADOS
 * ====================
 *
 * Cada correo tiene asignado un hash SHA-256 individual.
 * Nunca guardar las contraseñas originales en este archivo.
 */

export interface AuthorizedUser {
  passwordHash: string;
  active: boolean;
}

export const authorizedUsers: Record<string, AuthorizedUser> = {
  // Ejemplo de estructura:
  // "alumno@gmail.com": {
  //   passwordHash: "HASH_SHA256_DE_LA_CONTRASEÑA",
  //   active: true,
  // },
  "pamelab504609@gmail.com": {
     passwordHash: "591005e14f8446bcbb4172e07b57377cf44eaa99342eca7892dfc68582e6d705",
      active: true
     },
     "tuillierlucass@gmail.com": {
       passwordHash: "42eef073211a065c495554ab22f8cdeda585b4d8d60266c16a79633306b5077a",
       active: true 
     },
    "reparaciondecelulares104@gmail.com": {
       passwordHash: "591005e14f8446bcbb4172e07b57377cf44eaa99342eca7892dfc68582e6d705",
       active: true 
     },
};
