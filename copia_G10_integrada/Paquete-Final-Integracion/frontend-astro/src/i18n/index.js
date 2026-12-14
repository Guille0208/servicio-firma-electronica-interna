
import es from './es.json';
import qu from './qu.json';

// Diccionarios disponibles
const idiomas = { es, qu };

// Identificador para recordar el idioma elegido
const CLAVE_IDIOMA = 'esperanzaVivaIdioma';

// Obtener idioma actual
export function obtenerIdioma() {
  if (typeof window === 'undefined') return 'es';

  const guardado = localStorage.getItem(CLAVE_IDIOMA);

  return guardado === 'qu' ? 'qu' : 'es';
}

// Guardar idioma seleccionado
export function cambiarIdioma(idioma) {
  const elegido = idioma === 'qu' ? 'qu' : 'es';

  localStorage.setItem(CLAVE_IDIOMA, elegido);

  aplicarTraducciones();

  // Avisar a los componentes creados dinámicamente.
  document.dispatchEvent(
    new CustomEvent('idiomaEVActualizado', {
      detail: { idioma: elegido }
    })
  );
}

// Obtener traducción por su clave
export function traducir(clave, idioma = obtenerIdioma()) {
  return idiomas[idioma]?.[clave] ?? es[clave] ?? clave;
}

// Traducir los elementos visibles de la página
export function aplicarTraducciones() {
  const idioma = obtenerIdioma();

  document.documentElement.lang = idioma === 'qu' ? 'qu' : 'es';

  document.querySelectorAll('[data-i18n]').forEach((elemento) => {
    const clave = elemento.getAttribute('data-i18n');

    if (clave) {
      elemento.textContent = traducir(clave, idioma);
    }
  });

document.querySelectorAll('[data-i18n-placeholder]').forEach((elemento) => {
  const clave = elemento.getAttribute('data-i18n-placeholder');

  if (clave) {
    elemento.setAttribute('placeholder', traducir(clave, idioma));
  }
});

// TAREA 10 - Traducir nombres accesibles
document.querySelectorAll('[data-i18n-aria-label]').forEach((elemento) => {
  const clave = elemento.getAttribute('data-i18n-aria-label');

  if (clave) {
    elemento.setAttribute('aria-label', traducir(clave, idioma));
    elemento.setAttribute('title', traducir(clave, idioma));
  }
});

  const selector = document.getElementById('selectorIdioma');

  if (selector) {
    selector.value = idioma;
  }
}
