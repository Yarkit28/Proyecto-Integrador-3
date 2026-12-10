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
            <h2 class="h4 mb-3">Tu carrito</h2>
            <div class="alert alert-secondary">
                Tu carrito está vacío. <a href="index.html">Ver el catálogo</a>
            </div>`;
        return;
    }

    const filas = carrito.map((p) => `
        <tr>
            <td>
                <div class="fw-semibold">${escaparHTML(p.nombre)}</div>
                <div class="small text-secondary d-sm-none">${formatearPrecio(p.precio)} c/u</div>
            </td>
            <td class="d-none d-sm-table-cell">${formatearPrecio(p.precio)}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group" aria-label="Cantidad de ${escaparHTML(p.nombre)}">
                    <button class="btn btn-outline-secondary" data-accion="restar" data-id="${p.id}" aria-label="Quitar una unidad">−</button>
                    <span class="btn btn-light disabled">${p.cantidad}</span>
                    <button class="btn btn-outline-secondary" data-accion="sumar" data-id="${p.id}" aria-label="Agregar una unidad">+</button>
                </div>
            </td>
            <td class="text-nowrap">${formatearPrecio(p.precio * p.cantidad)}</td>
            <td class="text-end">
                <button class="btn btn-sm btn-outline-danger" data-accion="eliminar" data-id="${p.id}" aria-label="Quitar ${escaparHTML(p.nombre)} del carrito">Quitar</button>
            </td>
        </tr>`).join('');

    contenedor.innerHTML = `
        <h2 class="h4 mb-3">Tu carrito</h2>
        <div class="row g-4">
            <div class="col-12 col-lg-8">
                <div class="table-responsive">
                    <table class="table table-hover align-middle bg-white mb-2">
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th class="d-none d-sm-table-cell">Precio</th>
                                <th>Cantidad</th>
                                <th>Subtotal</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>${filas}</tbody>
                    </table>
                </div>
                <button class="btn btn-outline-danger btn-sm" data-accion="vaciar">Vaciar carrito</button>
            </div>

            <div class="col-12 col-lg-4">
                <aside class="card">
                    <div class="card-body">
                        <h3 class="h5 card-title">Resumen del pedido</h3>
                        <div class="d-flex justify-content-between mb-1">
                            <span class="text-secondary">Productos</span>
                            <span>${totalProductos()}</span>
                        </div>
                        <hr>
                        <div class="d-flex justify-content-between h4 mb-3">
                            <span>Total</span>
                            <span>${formatearPrecio(totalPrecio())}</span>
                        </div>
                        <!-- Por ahora solo navega a pedido.html; el envío del pedido se conecta después -->
                        <a id="btn-confirmar" href="pedido.html" class="btn btn-primary btn-lg w-100">Confirmar Pedido</a>
                        <a href="index.html" class="btn btn-link w-100 mt-2">Seguir comprando</a>
                    </div>
                </aside>
            </div>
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
