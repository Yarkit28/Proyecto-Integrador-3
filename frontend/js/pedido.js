// Confirmación y historial de pedidos en pedido.html.
import { obtenerPedidos } from './api.js';
import { escaparHTML, formatearPrecio } from './carrito.js'; // también actualiza el contador del nav
import { mostrarCargando, mostrarError, mostrarVacio, limpiarEstado } from './ui.js';
import './sesion.js';

const estado = document.getElementById('estado-pedidos');
const tabla = document.getElementById('tabla-pedidos');

// Estados que maneja el backend: pendiente, confirmado, preparacion, entregado, cancelado
const ESTADOS = {
    pendiente: { texto: 'Pendiente', clase: 'text-bg-warning' },
    confirmado: { texto: 'Confirmado', clase: 'text-bg-info' },
    preparacion: { texto: 'En preparación', clase: 'text-bg-primary' },
    entregado: { texto: 'Entregado', clase: 'text-bg-success' },
    cancelado: { texto: 'Cancelado', clase: 'text-bg-danger' }
};

function formatearFecha(valor) {
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? (valor ?? '—') : fecha.toLocaleDateString('es-MX');
}

function etiquetaEstado(valor) {
    const info = ESTADOS[valor] ?? { texto: valor ?? '—', clase: 'text-bg-secondary' };
    return `<span class="badge ${info.clase}">${escaparHTML(String(info.texto))}</span>`;
}

function mostrarFolio() {
    const folio = new URLSearchParams(window.location.search).get('folio');
    if (folio) document.getElementById('folio-pedido').textContent = `Folio: ${folio}`;
}

function pintarPedidos(pedidos) {
    const filas = pedidos.map((p) => `
        <tr>
            <td class="text-nowrap">${escaparHTML(String(p.folio ?? p.id ?? '—'))}</td>
            <td>${escaparHTML(String(formatearFecha(p.creado_en)))}</td>
            <td class="text-nowrap">${p.total != null ? formatearPrecio(p.total) : '—'}</td>
            <td>${etiquetaEstado(p.estado)}</td>
        </tr>`).join('');

    tabla.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle bg-white">
                <thead>
                    <tr>
                        <th>Folio</th>
                        <th>Fecha</th>
                        <th>Total</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>`;
}

async function iniciar() {
    tabla.innerHTML = '';
    mostrarCargando(estado, 'Cargando pedidos...');

    let pedidos;
    try {
        pedidos = await obtenerPedidos();
    } catch (error) {
        console.error(error);

        if (error.status === 401) {
            estado.innerHTML = `
                <div class="alert alert-info" role="status">
                    Inicia sesión para ver tu historial de pedidos.
                    <a href="login.html?volver=pedido.html">Iniciar sesión</a>
                </div>`;
        } else if (error.status === 403) {
            // El backend hoy solo deja listar pedidos al rol admin
            mostrarVacio(estado, 'El historial de pedidos todavía no está disponible para cuentas de cliente.');
        } else {
            mostrarError(estado, 'No se pudo cargar el historial de pedidos.', iniciar);
        }
        return;
    }

    if (pedidos.length === 0) {
        mostrarVacio(estado, 'Aún no tienes pedidos anteriores.');
        return;
    }

    limpiarEstado(estado);
    pintarPedidos(pedidos);
}

mostrarFolio();
iniciar();
