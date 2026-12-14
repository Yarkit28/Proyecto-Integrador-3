// Muestra en el menú quién inició sesión (o el enlace para entrar).
// Se importa en todas las páginas; se ejecuta solo.
import { obtenerSesion, cerrarSesion } from './api.js';

export function pintarSesionNav() {
    const contenedor = document.getElementById('sesion-nav');
    if (!contenedor) return;

    contenedor.replaceChildren();
    const sesion = obtenerSesion();

    if (!sesion) {
        const enlace = document.createElement('a');
        enlace.href = 'login.html';
        enlace.textContent = 'Iniciar sesión';
        contenedor.append(enlace);
        return;
    }

    const saludo = document.createElement('span');
    saludo.className = 'small';
    saludo.textContent = `Hola, ${sesion.usuario.nombre}`; // textContent: no interpreta HTML

    const salir = document.createElement('button');
    salir.id = 'btn-salir';
    salir.type = 'button';
    salir.className = 'btn btn-sm btn-outline-light ms-2';
    salir.textContent = 'Salir';
    salir.addEventListener('click', () => {
        cerrarSesion();
        window.location.href = 'index.html';
    });

    contenedor.append(saludo, salir);
}

pintarSesionNav();
