// Pinta las tarjetas de productos en index.html.
import { obtenerProductos } from './api.js';
import { agregarAlCarrito, escaparHTML, formatearPrecio } from './carrito.js';

const contenedor = document.getElementById('contenedor-productos');

// Se usan solo mientras el backend no tenga la ruta /api/productos.
const PRODUCTOS_PRUEBA = [
    { id: 1, nombre: 'Caja de Leche', descripcion: 'Leche entera UHT, caja con 12 piezas de 1 L.', precio: 210 },
    { id: 2, nombre: 'Saco de Harina', descripcion: 'Harina de trigo, saco de 25 kg.', precio: 480 },
    { id: 3, nombre: 'Aceite Vegetal', descripcion: 'Aceite vegetal comestible, garrafa de 20 L.', precio: 650 },
    { id: 4, nombre: 'Bulto de Azúcar', descripcion: 'Azúcar estándar, bulto de 25 kg.', precio: 560 }
];

function crearTarjeta(producto) {
    const imagen = producto.imagen
        ? `<img src="${escaparHTML(producto.imagen)}" class="card-img-top" alt="${escaparHTML(producto.nombre)}">`
        : `<div class="producto-imagen">Sin imagen</div>`;

    return `
        <div class="col-12 col-sm-6 col-md-4 col-lg-3">
            <article class="card h-100">
                ${imagen}
                <div class="card-body d-flex flex-column">
                    <h2 class="h5 card-title">${escaparHTML(producto.nombre)}</h2>
                    <p class="card-text text-secondary">${escaparHTML(producto.descripcion)}</p>
                    <p class="h5 mt-auto">${formatearPrecio(producto.precio)}</p>
                    <button class="btn btn-primary mt-2" data-id="${escaparHTML(String(producto.id))}">Agregar al carrito</button>
                </div>
            </article>
        </div>`;
}

function pintarProductos(productos, usandoPrueba) {
    const aviso = usandoPrueba
        ? `<div class="alert alert-warning">
               No se pudo cargar el catálogo desde el servidor. Se muestran productos de prueba.
           </div>`
        : '';

    contenedor.innerHTML = `
        <h2 class="h4 mb-1">Productos en preventa</h2>
        <p class="text-secondary mb-3">Elige tus productos y agrégalos al carrito.</p>
        ${aviso}
        <div class="row g-3">${productos.map(crearTarjeta).join('')}</div>`;

    contenedor.addEventListener('click', (evento) => {
        const boton = evento.target.closest('button[data-id]');
        if (!boton) return;

        const producto = productos.find((p) => String(p.id) === boton.dataset.id);
        if (!producto) return;

        agregarAlCarrito(producto);

        boton.textContent = 'Agregado';
        boton.disabled = true;
        setTimeout(() => {
            boton.textContent = 'Agregar al carrito';
            boton.disabled = false;
        }, 800);
    });
}

async function iniciar() {
    contenedor.innerHTML = '<p class="text-secondary">Cargando productos…</p>';

    const productos = await obtenerProductos();

    if (productos.length > 0) {
        pintarProductos(productos, false);
    } else {
        pintarProductos(PRODUCTOS_PRUEBA, true);
    }
}

iniciar();
