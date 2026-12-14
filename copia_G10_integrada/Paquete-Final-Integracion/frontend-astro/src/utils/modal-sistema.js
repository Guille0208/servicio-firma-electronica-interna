
// ==========================================
// MODAL REUTILIZABLE - ESPERANZA VIVA
// ==========================================

let resolverModal = null;
let elementoAnterior = null;

function cerrarModalSistema(confirmado = false) {
  const modal = document.getElementById("modalSistema");

  if (!modal || modal.hidden) return;

  modal.hidden = true;

  document.removeEventListener("keydown", controlarTecladoModal);

  if (elementoAnterior?.isConnected) {
    elementoAnterior.focus();
  }

  if (resolverModal) {
    const resolver = resolverModal;
    resolverModal = null;
    resolver(confirmado);
  }
}

function controlarTecladoModal(evento) {
  if (evento.key === "Escape") {
    evento.preventDefault();
    cerrarModalSistema(false);
  }

  // Mantener el foco dentro del modal.
  if (evento.key === "Tab") {
    const modal = document.getElementById("modalSistema");
    if (!modal || modal.hidden) return;

    const controles = [
      ...modal.querySelectorAll("button:not([disabled]):not([hidden])")
    ];

    if (!controles.length) return;

    const primero = controles[0];
    const ultimo = controles[controles.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }
}

export function mostrarModalSistema({
  titulo = "Información",
  mensaje = "",
  tipo = "info",
  confirmar = false,
  textoAceptar = "Aceptar",
  textoCancelar = "Cancelar"
} = {}) {
  const modal = document.getElementById("modalSistema");

  if (!modal) {
    console.error("No se encontró ModalSistema.astro en la página.");
    return Promise.resolve(false);
  }

  // Evitar que una llamada anterior quede sin resolver.
  if (!modal.hidden) {
    cerrarModalSistema(false);
  }

  const iconos = {
    exito: "bi-check-circle-fill",
    error: "bi-x-circle-fill",
    advertencia: "bi-exclamation-triangle-fill",
    confirmar: "bi-question-circle-fill",
    info: "bi-info-circle-fill"
  };

  const colores = {
    exito: "#22c55e",
    error: "#fb7185",
    advertencia: "#facc15",
    confirmar: "#38bdf8",
    info: "#38bdf8"
  };

  const tituloElemento = document.getElementById("modalSistemaTitulo");
  const mensajeElemento = document.getElementById("modalSistemaMensaje");
  const iconoElemento = document.getElementById("modalSistemaIcono");
  const botonAceptar = document.getElementById("modalSistemaAceptar");
  const botonCancelar = document.getElementById("modalSistemaCancelar");
  const contenido = modal.querySelector(".modal-sistema-contenido");

  tituloElemento.textContent = titulo;
  mensajeElemento.textContent = mensaje;

  iconoElemento.innerHTML =
    `<i class="bi ${iconos[tipo] || iconos.info}"></i>`;
  iconoElemento.style.color = colores[tipo] || colores.info;

  botonAceptar.textContent = textoAceptar;
  botonCancelar.textContent = textoCancelar;
  botonCancelar.hidden = !confirmar;

  elementoAnterior = document.activeElement;

  modal.hidden = false;

  document.addEventListener("keydown", controlarTecladoModal);

  if (confirmar) {
    botonCancelar.focus();
  } else {
    botonAceptar.focus();
  }

  return new Promise((resolve) => {
    resolverModal = resolve;

    botonAceptar.onclick = () => cerrarModalSistema(true);
    botonCancelar.onclick = () => cerrarModalSistema(false);

    // No cerramos al hacer clic fuera en acciones importantes.
    contenido?.setAttribute("tabindex", "-1");
  });
}
