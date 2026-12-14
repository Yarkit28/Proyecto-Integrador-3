// Cambiar esta URL cuando el backend esté desplegado en Render
// (por ejemplo: 'https://tu-servicio.onrender.com/api')
const API_URL = 'https://proyecto-integrador-3-jslr.onrender.com/api';

// true = no llama al backend y usa los datos de prueba de este archivo.
const USAR_DATOS_PRUEBA = false;

// TEMPORAL: POST /pedidos exige cliente_id y todavía no hay login ni registro.
// 1 = "Cliente de Prueba" que crea database/schema.sql.
export const CLIENTE_ID = 1;

// ---------- Datos de prueba (misma forma que devuelve este módulo) ----------

const PRODUCTOS_PRUEBA = [
    { id: 1, categoria_id: 1, categoria: 'Ropa', sku: 'DAN-001', nombre: 'Playera Básica Preventa', descripcion: 'Algodón peinado edición preventa', precio: 299, stock: 50, imagen: null },
    { id: 2, categoria_id: 2, categoria: 'Accesorios', sku: 'DAN-002', nombre: 'Gorra Clásica DANSA', descripcion: 'Ajustable con bordado frontal', precio: 249, stock: 35, imagen: null }
];

const PEDIDOS_PRUEBA = [
    { id: 2, folio: 'DAN-20261208-4F2A9C', estado: 'pendiente', total: '249.00', creado_en: '2026-12-08T16:30:00.000Z' },
    { id: 1, folio: 'DAN-20261201-B71E03', estado: 'entregado', total: '598.00', creado_en: '2026-12-01T10:15:00.000Z' }
];

// ---------- Peticiones ----------

// Hace la petición y devuelve el JSON. Si el servidor responde con error lanza
// un Error con el "mensaje" del backend y el código HTTP en error.status.
async function pedir(ruta, opciones) {
    const respuesta = await fetch(`${API_URL}${ruta}`, opciones);

    let cuerpo = null;
    try {
        cuerpo = await respuesta.json();
    } catch {
        // la respuesta no traía JSON
    }

    if (!respuesta.ok) {
        const error = new Error(cuerpo?.mensaje || `El servidor respondió ${respuesta.status}`);
        error.status = respuesta.status;
        throw error;
    }
    return cuerpo;
}

// El backend responde { ok, total, data: [...] }
async function pedirLista(ruta) {
    const cuerpo = await pedir(ruta);
    if (!Array.isArray(cuerpo?.data)) {
        throw new Error(`Respuesta inesperada en ${ruta}: se esperaba { data: [...] }`);
    }
    return cuerpo.data;
}

// Convierte un producto del backend a los nombres que usa la interfaz.
// OJO: MySQL devuelve los DECIMAL (precio) como texto, por eso el Number().
function normalizarProducto(p) {
    return {
        id: p.id,
        categoria_id: p.categoria_id,
        categoria: p.categoria_nombre,
        sku: p.sku,
        nombre: p.nombre,
        descripcion: p.descripcion ?? '',
        precio: Number(p.precio),
        stock: Number(p.stock_preventa),
        imagen: p.imagen_url
    };
}

// GET /api/productos
export async function obtenerProductos() {
    if (USAR_DATOS_PRUEBA) return PRODUCTOS_PRUEBA;
    const lista = await pedirLista('/productos');
    return lista.map(normalizarProducto);
}

// GET /api/pedidos?cliente_id=...
export async function obtenerPedidos(clienteId = CLIENTE_ID) {
    if (USAR_DATOS_PRUEBA) return PEDIDOS_PRUEBA;
    return pedirLista(`/pedidos?cliente_id=${encodeURIComponent(clienteId)}`);
}

// POST /api/pedidos  { cliente_id, items: [{ producto_id, cantidad }] }
// "carrito" es la lista guardada en localStorage: [{ id, nombre, precio, cantidad }]
export async function crearPedido(carrito) {
    if (USAR_DATOS_PRUEBA) return { id: 0, folio: 'DAN-PRUEBA', estado: 'pendiente' };

    const cuerpo = await pedir('/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            cliente_id: CLIENTE_ID,
            items: carrito.map((p) => ({ producto_id: p.id, cantidad: p.cantidad }))
        })
    });
    return cuerpo.data;
}
