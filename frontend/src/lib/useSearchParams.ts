import { useSearchParams as useRRSearchParams } from "react-router-dom";

// Reproduce la API de next/navigation: devuelve el URLSearchParams directo.
// React Router v7 devuelve [URLSearchParams, SetURLSearchParams]; aquí
// retornamos solo el objeto de parámetros para mantener los componentes
// movidos desde el proyecto Next.js original sin más cambios.
export function useSearchParams(): URLSearchParams {
  const [params] = useRRSearchParams();
  return params;
}
