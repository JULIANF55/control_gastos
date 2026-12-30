/**
 * Controla la edición compilada:
 * - false (por defecto, APK Android): incluye JuliFor3D completo (calculadora 3D, filamentos y negocio).
 * - true (página web pública en GitHub Pages): solo finanzas personales, sin la parte del emprendimiento.
 */
export const IS_PUBLIC_WEB = import.meta.env.VITE_PUBLIC_WEB === 'true';
