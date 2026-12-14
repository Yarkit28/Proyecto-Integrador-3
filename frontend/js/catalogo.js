// Pinta las tarjetas de productos en index.html.
import { obtenerProductos } from './api.js';
import { agregarAlCarrito, escaparHTML, formatearPrecio } from './carrito.js';
import { mostrarCargando, mostrarError, mostrarVacio, limpiarEstado } from './ui.js';
import './sesion.js';

const contenedor = document.getElementById('contenedor-productos');
const estado = document.getElementById('estado-catalogo');
const filtro = document.getElementById('filtro-categoria');

let productos = [];

function crearTarjeta(producto) {
    const imagen = producto.imagen
        ? `<img src="${escaparHTML(producto.imagen)}" class="card-img-top" alt="${escaparHTML(producto.nombre)}">`
        : `<div class="producto-imagen">Sin imagen</div>`;

    const categoria = producto.categoria
        ? `<span class="badge text-bg-light border align-self-start mb-2">${escaparHTML(producto.categoria)}</span>`
        : '';

    const agotado = producto.stock <= 0;

    return `
        <div class="col-12 col-sm-6 col-md-4 col-lg-3">
            <article class="card h-100">
                ${imagen}
                <div class="card-body d-flex flex-column">
                    ${categoria}
                    <h2 class="h5 card-title">${escaparHTML(producto.nombre)}</h2>
                    <p class="card-text text-secondary">${escaparHTML(producto.descripcion)}</p>
                    <p class="small text-secondary mb-1">Stock de preventa: ${producto.stock}</p>
                    <p class="h5 mt-auto">${formatearPrecio(producto.precio)}</p>
                    <button class="btn btn-primary mt-2" data-id="${escaparHTML(String(producto.id))}" ${agotado ? 'disabled' : ''}>
                        ${agotado ? 'Agotado' : 'Agregar al carrito'}
                    </button>
                </div>
            </article>
        </div>`;
}

function productosFiltrados() {
    const elegida = filtro.value;
    if (elegida === 'todas') return productos;
    return productos.filter((p) => String(p.categoria_id) === elegida);
}

function pintarProductos() {
    const visibles = productosFiltrados();

    if (visibles.length === 0) {
        contenedor.innerHTML = '';
        mostrarVacio(estado, 'No hay productos en esta categoría.');
        return;
    }

    limpiarEstado(estado);
    contenedor.innerHTML = visibles.map(crearTarjeta).join('');
}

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

filtro.addEventListener('change', pintarProductos);

// Las categorías salen de los propios productos, así no se muestran categorías vacías.
function llenarCategorias() {
    const categorias = new Map();
    productos.forEach((p) => {
        if (p.categoria_id != null && p.categoria) categorias.set(p.categoria_id, p.categoria);
    });

    filtro.innerHTML = '<option value="todas" selected>Todas las categorías</option>'
        + [...categorias].map(([id, nombre]) =>
            `<option value="${escaparHTML(String(id))}">${escaparHTML(nombre)}</option>`).join('');
}

async function iniciar() {
    contenedor.innerHTML = '';
    filtro.disabled = true;
    mostrarCargando(estado);

    try {
        productos = await obtenerProductos();
    } catch (error) {
        console.error(error);
        mostrarError(estado, 'No se pudo cargar el catálogo. Revisa tu conexión o intenta de nuevo.', iniciar);
        return;
    }

    if (productos.length === 0) {
        mostrarVacio(estado, 'No hay productos disponibles.');
        return;
    }

    llenarCategorias();
    filtro.disabled = false;
    pintarProductos();
}

iniciar();
