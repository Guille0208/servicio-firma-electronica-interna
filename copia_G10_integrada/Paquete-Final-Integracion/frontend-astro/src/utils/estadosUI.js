
/*
  ESPERANZA VIVA
  Control reutilizable de estados de la interfaz.

  Estados:
  ideal, vacio, carga, error.

  El estado limite se combina con los demás
  mediante CSS y paginación.
*/

const ESTADOS_VALIDOS = new Set([
  "ideal",
  "vacio",
  "carga",
  "error"
]);

export function crearControlEstadosUI(id, opciones = {}) {
  const contenedor = document.getElementById(id);

  if (!contenedor) {
    console.warn(
      `[Esperanza Viva] No existe el componente: ${id}`
    );
    return null;
  }

  const botonReintentar = contenedor.querySelector(
    '[data-accion="reintentar"]'
  );

  const botonLimpiar = contenedor.querySelector(
    '[data-accion="limpiar"]'
  );

  let alReintentar = opciones.alReintentar || null;
  let alLimpiar = opciones.alLimpiar || null;

  function mostrar(estado) {
    if (!ESTADOS_VALIDOS.has(estado)) {
      console.warn("Estado UI no válido:", estado);
      return;
    }

    contenedor.dataset.estado = estado;
    contenedor.setAttribute(
      "aria-busy",
      String(estado === "carga")
    );
  }

  function reintentar() {
    if (typeof alReintentar === "function") {
      mostrar("carga");
      alReintentar();
    }
  }

  function limpiar() {
    if (typeof alLimpiar === "function") {
      alLimpiar();
    }
  }

  botonReintentar?.addEventListener(
    "click",
    reintentar
  );

  botonLimpiar?.addEventListener(
    "click",
    limpiar
  );

  return {
    mostrar,

    obtenerEstado() {
      return contenedor.dataset.estado;
    },

    configurarReintentar(funcion) {
      alReintentar = funcion;
    },

    configurarLimpiar(funcion) {
      alLimpiar = funcion;
    }
  };
}
