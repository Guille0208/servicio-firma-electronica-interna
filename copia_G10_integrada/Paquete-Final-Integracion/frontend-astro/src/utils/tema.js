import "../styles/temas-accesibles.css";

const CLAVE_TEMA = "evTema";

export function obtenerTema() {
  try {
    return localStorage.getItem(CLAVE_TEMA) === "claro"
      ? "claro"
      : "oscuro";
  } catch {
    return "oscuro";
  }
}

export function aplicarTema(tema) {
  const temaFinal = tema === "claro" ? "claro" : "oscuro";

  document.documentElement.dataset.tema = temaFinal;
  document.documentElement.style.colorScheme =
    temaFinal === "claro" ? "light" : "dark";

  return temaFinal;
}

/* PASO 639: SELECTOR DE CUATRO APARIENCIAS */
export function configurarTema() {
  const boton = document.getElementById("btnAlternarTema");

  let temaActual = aplicarTema(obtenerTema());

  const claveAccesibilidad = "evAccesibilidad";
  const opcionesAccesibilidad = [
    "alto-contraste",
    "colores-accesibles"
  ];

  let accesibilidad = "";

  try {
    const guardado = localStorage.getItem(claveAccesibilidad);
    if (opcionesAccesibilidad.includes(guardado)) {
      accesibilidad = guardado;
    }
  } catch {
    accesibilidad = "";
  }

  function aplicarApariencia() {
    aplicarTema(temaActual);

    if (accesibilidad) {
      document.documentElement.dataset.accesibilidad =
        accesibilidad;
    } else {
      delete document.documentElement.dataset.accesibilidad;
    }
  }

  aplicarApariencia();

  if (!boton || boton.dataset.selectorEV === "listo") return;

  boton.dataset.selectorEV = "listo";

  const estilo = document.createElement("style");
  estilo.textContent = `
    .ev-menu-apariencia {
      position: fixed;
      z-index: 10000;
      width: 238px;
      max-width: calc(100vw - 20px);
      padding: 8px;
      border-radius: 12px;
      border: 1px solid #a0a0a0;
      background: #242424;
      color: #fff;
      box-shadow: 0 10px 30px rgba(0,0,0,.35);
    }

    .ev-menu-apariencia[hidden] {
      display: none !important;
    }

    .ev-menu-titulo {
      padding: 8px 10px 10px;
      font-size: 13px;
      font-weight: 700;
      color: #facc15;
    }

    .ev-menu-opcion {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 10px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: inherit;
      font-size: 13px;
      text-align: left;
      cursor: pointer;
    }

    .ev-menu-opcion:hover,
    .ev-menu-opcion:focus-visible {
      background: #454545;
      outline: 2px solid #facc15;
      outline-offset: -2px;
    }

    .ev-menu-opcion[aria-checked="true"] {
      background: #55430b;
      color: #ffe082;
      font-weight: 700;
    }

    .ev-menu-opcion i {
      width: 18px;
      text-align: center;
    }

    html[data-tema="claro"] .ev-menu-apariencia {
      background: #fff;
      color: #222;
      border-color: #9ca3af;
    }

    html[data-tema="claro"] .ev-menu-titulo {
      color: #765300;
    }

    html[data-tema="claro"] .ev-menu-opcion:hover,
    html[data-tema="claro"] .ev-menu-opcion:focus-visible {
      background: #f3f4f6;
    }

    html[data-tema="claro"] .ev-menu-opcion[aria-checked="true"] {
      background: #fff0bc;
      color: #5c4300;
    }
  `;

  document.head.appendChild(estilo);

  const menu = document.createElement("div");
  menu.className = "ev-menu-apariencia";
  menu.id = "evMenuApariencia";
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Opciones de apariencia");

  const titulo = document.createElement("div");
  titulo.className = "ev-menu-titulo";
  titulo.textContent = "Apariencia del sistema";
  menu.appendChild(titulo);

  const opciones = [
    {
      id: "oscuro",
      texto: "Oscuro",
      icono: "bi-moon-stars-fill"
    },
    {
      id: "claro",
      texto: "Claro",
      icono: "bi-sun-fill"
    },
    {
      id: "alto-contraste",
      texto: "Alto contraste",
      icono: "bi-circle-half"
    },
    {
      id: "colores-accesibles",
      texto: "Modo daltonismo",
      icono: "bi-palette-fill"
    }
  ];

  function opcionSeleccionada() {
    return accesibilidad || temaActual;
  }

  function actualizarMenu() {
    menu.querySelectorAll("[data-opcion]").forEach(item => {
      item.setAttribute(
        "aria-checked",
        String(item.dataset.opcion === opcionSeleccionada())
      );
    });
  }

  function cerrarMenu(devolverFoco = false) {
    const estabaAbierto = !menu.hidden;
    menu.hidden = true;
    boton.setAttribute("aria-expanded", "false");

    if (devolverFoco && estabaAbierto) {
      boton.focus();
    }
  }

  function posicionarMenu() {
    const rect = boton.getBoundingClientRect();
    const ancho = 238;

    const izquierda = Math.max(
      10,
      Math.min(
        rect.right - ancho,
        window.innerWidth - ancho - 10
      )
    );

    menu.style.left = izquierda + "px";
    menu.style.top = Math.max(
      10,
      Math.min(
        rect.bottom + 8,
        window.innerHeight - menu.offsetHeight - 10
      )
    ) + "px";
  }

  function seleccionarApariencia(opcion) {
    if (opcion === "claro" || opcion === "oscuro") {
      temaActual = opcion;
      accesibilidad = "";
    } else if (opcionesAccesibilidad.includes(opcion)) {
      accesibilidad = opcion;
    } else {
      return;
    }

    try {
      localStorage.setItem("evTema", temaActual);

      if (accesibilidad) {
        localStorage.setItem(
          claveAccesibilidad,
          accesibilidad
        );
      } else {
        localStorage.removeItem(claveAccesibilidad);
      }
    } catch {
      // El cambio visual funciona aunque falle el almacenamiento.
    }

    aplicarApariencia();
    actualizarMenu();
    cerrarMenu(true);

    document.dispatchEvent(
      new CustomEvent("temaEVActualizado", {
        detail: {
          tema: temaActual,
          accesibilidad: accesibilidad || "ninguna"
        }
      })
    );
  }

  for (const opcion of opciones) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "ev-menu-opcion";
    item.dataset.opcion = opcion.id;
    item.setAttribute("role", "menuitemradio");

    const icono = document.createElement("i");
    icono.className = "bi " + opcion.icono;
    icono.setAttribute("aria-hidden", "true");

    const texto = document.createElement("span");
    texto.textContent = opcion.texto;

    item.append(icono, texto);
    item.addEventListener("click", () => {
      seleccionarApariencia(opcion.id);
    });

    menu.appendChild(item);
  }

  document.body.appendChild(menu);

  boton.replaceChildren();

  const iconoBoton = document.createElement("i");
  iconoBoton.className = "bi bi-palette-fill";
  iconoBoton.setAttribute("aria-hidden", "true");

  const textoBoton = document.createElement("span");
  textoBoton.textContent = "Apariencia";

  boton.append(iconoBoton, textoBoton);
  boton.setAttribute("aria-label", "Seleccionar apariencia");
  boton.setAttribute("aria-haspopup", "menu");
  boton.setAttribute("aria-controls", menu.id);
  boton.setAttribute("aria-expanded", "false");
  boton.removeAttribute("aria-pressed");

  boton.addEventListener("click", () => {
    if (!menu.hidden) {
      cerrarMenu();
      return;
    }

    actualizarMenu();
    menu.hidden = false;
    posicionarMenu();

    const seleccionado = menu.querySelector(
      '[aria-checked="true"]'
    );

    (seleccionado || menu.querySelector("button"))?.focus();
    boton.setAttribute("aria-expanded", "true");
  });

  document.addEventListener("pointerdown", evento => {
    if (
      !menu.hidden &&
      !menu.contains(evento.target) &&
      !boton.contains(evento.target)
    ) {
      cerrarMenu();
    }
  });

  document.addEventListener("keydown", evento => {
    if (menu.hidden) return;

    if (evento.key === "Escape") {
      cerrarMenu(true);
    }
  });

  window.addEventListener("resize", () => cerrarMenu());
  window.addEventListener("scroll", () => cerrarMenu(), true);

  document.addEventListener(
    "idiomaEVActualizado",
    () => {
      textoBoton.textContent = "Apariencia";
      titulo.textContent = "Apariencia del sistema";
    }
  );

  actualizarMenu();
}