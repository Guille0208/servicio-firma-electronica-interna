
/**
 * Esperanza Viva
 * Menú lateral responsive reutilizable.
 * Administrador, Director, Conciliador,
 * Abogado, Notificador y Secretario.
 */

export function iniciarMenuMovil() {
  const configurar = () => {
    const sidebar = document.querySelector('.sidebar-viva');

    if (!sidebar || document.getElementById('evMenuBoton')) {
      return;
    }

    const boton = document.createElement('button');
    boton.id = 'evMenuBoton';
    boton.className = 'ev-menu-boton';
    boton.type = 'button';
    boton.textContent = '☰';
    boton.setAttribute('aria-label', 'Abrir menú de navegación');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-controls', 'evMenuLateral');

    sidebar.id ||= 'evMenuLateral';
    boton.setAttribute('aria-controls', sidebar.id);

    const fondo = document.createElement('div');
    fondo.className = 'ev-menu-fondo';
    fondo.setAttribute('aria-hidden', 'true');

    const cerrar = document.createElement('button');
    cerrar.className = 'ev-menu-cerrar';
    cerrar.type = 'button';
    cerrar.textContent = '×';
    cerrar.setAttribute('aria-label', 'Cerrar menú de navegación');

    document.body.appendChild(boton);
    document.body.appendChild(fondo);
    sidebar.prepend(cerrar);

    const esMovil = () =>
      window.matchMedia('(max-width: 768px)').matches;

    function actualizarAccesibilidad() {
      const abierto =
        esMovil() &&
        document.body.classList.contains('ev-menu-open');

      boton.setAttribute(
        'aria-expanded',
        String(abierto)
      );

      sidebar.inert = esMovil() && !abierto;
    }

    function abrirMenu() {
      if (!esMovil()) return;

      document.body.classList.add('ev-menu-open');
      actualizarAccesibilidad();
      cerrar.focus();
    }

    function cerrarMenu(devolverFoco = true) {
      document.body.classList.remove('ev-menu-open');
      actualizarAccesibilidad();

      if (devolverFoco && esMovil()) {
        boton.focus();
      }
    }

    boton.addEventListener('click', abrirMenu);

    cerrar.addEventListener('click', () => {
      cerrarMenu();
    });

    fondo.addEventListener('click', () => {
      cerrarMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (
        event.key === 'Escape' &&
        document.body.classList.contains('ev-menu-open')
      ) {
        cerrarMenu();
      }
    });

    sidebar.querySelectorAll('a[href]').forEach((enlace) => {
      enlace.addEventListener('click', () => {
        cerrarMenu(false);
      });
    });

    window.addEventListener('resize', () => {
      if (!esMovil()) {
        cerrarMenu(false);
      }

      actualizarAccesibilidad();
    });

    document.body.classList.add('ev-menu-ready');
    actualizarAccesibilidad();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', configurar, {
      once: true
    });
  } else {
    configurar();
  }
}
