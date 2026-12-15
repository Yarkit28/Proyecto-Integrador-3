// Estados comunes de la interfaz (Bootstrap 5): cargando, error y vacío.
import { escaparHTML } from './carrito.js';

export function mostrarCargando(contenedor, mensaje = 'Cargando...') {
    contenedor.innerHTML = `
        <div class="text-center py-5">
            <div class="spinner-border" role="status" aria-hidden="true"></div>
            <p class="mt-2 mb-0 text-secondary" role="status">${escaparHTML(mensaje)}</p>
        </div>`;
}

export function mostrarError(contenedor, mensaje, reintentar) {
    contenedor.innerHTML = `
        <div class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2" role="alert">
            <span>${escaparHTML(mensaje)}</span>
            ${reintentar ? '<button type="button" class="btn btn-sm btn-outline-danger">Reintentar</button>' : ''}
        </div>`;

    if (reintentar) contenedor.querySelector('button').addEventListener('click', reintentar);
}

export function mostrarVacio(contenedor, mensaje) {
    contenedor.innerHTML = `<div class="alert alert-secondary" role="status">${escaparHTML(mensaje)}</div>`;
}

export function limpiarEstado(contenedor) {
    contenedor.innerHTML = '';
}
