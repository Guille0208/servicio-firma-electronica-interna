
export function obtenerApiUrl() {
  const hostname = window.location.hostname;

  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1'
  ) {
    return 'http://127.0.0.1:3010/api';
  }

// Plataforma pública de Esperanza Viva.
  return 'http://127.0.0.1:3010/api';
}
