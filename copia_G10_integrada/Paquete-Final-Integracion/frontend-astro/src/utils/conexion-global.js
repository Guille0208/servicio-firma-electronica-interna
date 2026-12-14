
import { obtenerApiUrl } from './api.js';
import '../styles/conexion-global.css';

let iniciado = false;
let estadoActual = 'inicial';
let solicitudActual = 0;
let temporizadorAviso = null;
let comprobacionEnCurso = false;

const API = obtenerApiUrl();

function actualizarAviso(estado, mensaje) {
  const aviso = document.getElementById('evConexionGlobal');
  if (!aviso) return;

  clearTimeout(temporizadorAviso);

  estadoActual = estado;
  aviso.dataset.estado = estado;

  const texto = aviso.querySelector('.ev-conexion-texto');
  const icono = aviso.querySelector('.ev-conexion-icono');
  const boton = aviso.querySelector('.ev-conexion-reintentar');

  const iconos = {
    desconectado: 'bi-wifi-off',
    reconectando: 'bi-arrow-repeat',
    restablecido: 'bi-wifi',
    servidor: 'bi-exclamation-triangle'
  };

  if (texto) texto.textContent = mensaje;

  if (icono) {
    icono.className = `bi ${iconos[estado] || 'bi-wifi'} ev-conexion-icono`;
  }

  if (boton) {
    boton.hidden = !['desconectado', 'servidor'].includes(estado);
  }

  aviso.hidden = estado === 'inicial';

  if (estado === 'restablecido') {
    temporizadorAviso = setTimeout(() => {
      if (estadoActual === 'restablecido') {
        aviso.hidden = true;
      }
    }, 2500);
  }
}

async function comprobarConexion(mostrarExito = true) {

  if (comprobacionEnCurso) return;

  comprobacionEnCurso = true;

  const identificador = ++solicitudActual;

  // Mostrar el aviso solo cuando hay una reconexión real.
  // Al abrir una página normalmente, comprobar en silencio.
  if (
    mostrarExito ||
    estadoActual === 'desconectado' ||
    estadoActual === 'servidor'
  ) {
    actualizarAviso(
      'reconectando',
      'Reconectando... Comprobando la conexión con Esperanza Viva.'
    );

    // Mantener visible brevemente el aviso al reconectar.
    await new Promise(resolve => setTimeout(resolve, 700));
  }

  if (identificador !== solicitudActual) {
    comprobacionEnCurso = false;
    return;
  }

  // Si el navegador continúa sin internet,
  // informar al usuario sin intentar enviar peticiones.
  if (!navigator.onLine) {

    actualizarAviso(
      'desconectado',
      'Todavía no hay conexión a internet. Comprueba tu Wi-Fi o datos móviles e inténtalo nuevamente.'
    );

    comprobacionEnCurso = false;
    return;
  }

  const controlador = new AbortController();

  const limite = setTimeout(
    () => controlador.abort(),
    8000
  );

  try {

    const respuesta = await fetch(`${API}/health`, {
      method: 'GET',
      cache: 'no-store',
      signal: controlador.signal
    });

    if (!respuesta.ok) {
      throw new Error(`Servidor HTTP ${respuesta.status}`);
    }

    if (identificador !== solicitudActual || !navigator.onLine) {
      return;
    }

    if (mostrarExito) {

      actualizarAviso(
        'restablecido',
        'Conexión restablecida. Ya puedes continuar.'
      );

    } else {

      estadoActual = 'conectado';

      const aviso = document.getElementById(
        'evConexionGlobal'
      );

      if (aviso) aviso.hidden = true;
    }

  } catch (error) {

    if (identificador !== solicitudActual) return;

    actualizarAviso(
      navigator.onLine ? 'servidor' : 'desconectado',
      navigator.onLine
        ? 'No se pudo conectar con el servidor. Presiona Reconectar para intentar nuevamente.'
        : 'Sin conexión a internet. Comprueba tu conexión e inténtalo nuevamente.'
    );

  } finally {

    clearTimeout(limite);
    comprobacionEnCurso = false;

  }
}

export function iniciarConexionGlobal() {
  if (iniciado) return;
  iniciado = true;

  // Evitar duplicar el aviso si la página ya tiene uno propio.
  if (document.getElementById('avisoSinConexion')) {
    return;
  }

  const aviso = document.createElement('div');
  aviso.id = 'evConexionGlobal';
  aviso.className = 'ev-conexion-global';
  aviso.setAttribute('role', 'status');
  aviso.setAttribute('aria-live', 'polite');
  aviso.setAttribute('aria-atomic', 'true');
  aviso.hidden = true;

  aviso.innerHTML = `
    <i class="bi bi-wifi-off ev-conexion-icono" aria-hidden="true"></i>
    <span class="ev-conexion-texto"></span>
    <button type="button" class="ev-conexion-reintentar">
      Reconectar
    </button>
  `;

  document.body.appendChild(aviso);

  aviso.querySelector('.ev-conexion-reintentar')
    ?.addEventListener('click', () => {
      comprobarConexion(true);
    });

  window.addEventListener('offline', () => {
    solicitudActual++;
    actualizarAviso(
      'desconectado',
      'Sin conexión a internet. Comprueba tu conexión para continuar.'
    );
  });

  window.addEventListener('online', () => {
    comprobarConexion(true);
  });

  window.addEventListener('focus', () => {
    if (estadoActual === 'desconectado' || estadoActual === 'servidor') {
      comprobarConexion(true);
    }
  });

  // Detectar recuperación del backend aunque no cambie navigator.onLine.
  setInterval(() => {
    if (estadoActual === 'desconectado' || estadoActual === 'servidor') {
      comprobarConexion(true);
    }
  }, 15000);

  // Al abrir la página normalmente, no mostrar el aviso verde.
  comprobarConexion(false);
}
