// Lógica del carrito. Guarda los productos en localStorage (formato JSON).
// Estas funciones también las usa catalogo.js; la pantalla solo se pinta
// cuando existe #contenedor-carrito (es decir, en carrito.html).

const CLAVE_CARRITO = 'dansa_carrito';

const formatoMoneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export function formatearPrecio(valor) {
    return formatoMoneda.format(Number(valor) || 0);
}

export function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

// ---------- Acceso a localStorage ----------

export function obtenerCarrito() {
    try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
        return Array.isArray(guardado) ? guardado : [];
    } catch (error) {
        console.error('No se pudo leer el carrito', error);
        return [];
    }
}

function guardarCarrito(carrito) {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    actualizarContador();
}

// ---------- Operaciones ----------

export function agregarAlCarrito(producto) {
    const carrito = obtenerCarrito();
    const existente = carrito.find((item) => item.id === producto.id);

    if (existente) {
        existente.cantidad += 1;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio) || 0,
            cantidad: 1
        });
    }
    guardarCarrito(carrito);
}

export function cambiarCantidad(id, cambio) {
    const carrito = obtenerCarrito();
    const item = carrito.find((p) => p.id === id);
    if (!item) return;

    item.cantidad += cambio;
    guardarCarrito(carrito.filter((p) => p.cantidad > 0));
}

export function eliminarDelCarrito(id) {
    guardarCarrito(obtenerCarrito().filter((p) => p.id !== id));
}

export function vaciarCarrito() {
    guardarCarrito([]);
}

export function totalProductos() {
    return obtenerCarrito().reduce((suma, p) => suma + p.cantidad, 0);
}

export function totalPrecio() {
    return obtenerCarrito().reduce((suma, p) => suma + p.precio * p.cantidad, 0);
}

export function actualizarContador() {
    const contador = document.getElementById('contador-carrito');
    if (contador) contador.textContent = totalProductos();
}

// ---------- Pantalla del carrito ----------

function pintarCarrito() {
    const contenedor = document.getElementById('contenedor-carrito');
    const carrito = obtenerCarrito();

    if (carrito.length === 0) {
        contenedor.innerHTML = `
            <div class="alert alert-secondary">
                Tu carrito está vacío. <a href="index.html">Ver el catálogo</a>
            </div>`;
        return;
    }

    const filas = carrito.map((p) => `
        <tr>
            <td>${escaparHTML(p.nombre)}</td>
            <td>${formatearPrecio(p.precio)}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group" aria-label="Cantidad de ${escaparHTML(p.nombre)}">
                    <button class="btn btn-outline-secondary" data-accion="restar" data-id="${p.id}" aria-label="Quitar una unidad">−</button>
                    <span class="btn btn-light disabled">${p.cantidad}</span>
                    <button class="btn btn-outline-secondary" data-accion="sumar" data-id="${p.id}" aria-label="Agregar una unidad">+</button>
                </div>
            </td>
            <td>${formatearPrecio(p.precio * p.cantidad)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-danger" data-accion="eliminar" data-id="${p.id}">Quitar</button>
            </td>
        </tr>`).join('');

    contenedor.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle bg-white">
                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Cantidad</th>
                        <th>Subtotal</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <button class="btn btn-outline-danger" data-accion="vaciar">Vaciar carrito</button>
            <p class="h4 m-0">Total: ${formatearPrecio(totalPrecio())}</p>
        </div>`;
}

function manejarClick(evento) {
    const boton = evento.target.closest('[data-accion]');
    if (!boton) return;

    // El id puede ser número o texto, según lo que devuelva el backend.
    const id = obtenerCarrito().find((p) => String(p.id) === boton.dataset.id)?.id;

    switch (boton.dataset.accion) {
        case 'sumar': cambiarCantidad(id, 1); break;
        case 'restar': cambiarCantidad(id, -1); break;
        case 'eliminar': eliminarDelCarrito(id); break;
        case 'vaciar': vaciarCarrito(); break;
    }
    pintarCarrito();
}

// ---------- Inicio ----------

actualizarContador();

const contenedorCarrito = document.getElementById('contenedor-carrito');
if (contenedorCarrito) {
    contenedorCarrito.addEventListener('click', manejarClick);
    pintarCarrito();
}
