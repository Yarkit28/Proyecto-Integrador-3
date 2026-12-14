// URL del backend desplegado en Render.
// Para probar con un backend local cambiar por: 'http://localhost:3000/api'
const API_URL = 'https://proyecto-integrador-3-jslr.onrender.com/api';

// true = no llama al backend y usa los datos de prueba de este archivo.
const USAR_DATOS_PRUEBA = false;

const CLAVE_SESION = 'dansa_sesion';

// ---------- Datos de prueba (misma forma que devuelve este módulo) ----------

const PRODUCTOS_PRUEBA = [
    { id: 1, categoria_id: 1, categoria: 'Ropa', sku: 'DAN-001', nombre: 'Playera Básica Preventa', descripcion: 'Algodón peinado edición preventa', precio: 299, stock: 50, imagen: null },
    { id: 2, categoria_id: 2, categoria: 'Accesorios', sku: 'DAN-002', nombre: 'Gorra Clásica DANSA', descripcion: 'Ajustable con bordado frontal', precio: 249, stock: 35, imagen: null }
];

const PEDIDOS_PRUEBA = [
    { id: 2, folio: 'DAN-20261208-4F2A9C', estado: 'pendiente', total: '249.00', creado_en: '2026-12-08T16:30:00.000Z' },
    { id: 1, folio: 'DAN-20261201-B71E03', estado: 'entregado', total: '598.00', creado_en: '2026-12-01T10:15:00.000Z' }
];

// ---------- Sesión (token JWT guardado en localStorage) ----------

export function obtenerSesion() {
    try {
        const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));
        return sesion?.token && sesion?.usuario ? sesion : null;
    } catch {
        return null;
    }
}

function guardarSesion(token, usuario) {
    localStorage.setItem(CLAVE_SESION, JSON.stringify({ token, usuario }));
}

export function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
}

// ---------- Peticiones ----------

function crearError(mensaje, status) {
    const error = new Error(mensaje);
    error.status = status;
    return error;
}

// Hace la petición y devuelve el JSON. Si el servidor responde con error lanza
// un Error con el "mensaje" del backend y el código HTTP en error.status.
// conToken = true agrega "Authorization: Bearer <token>" (rutas protegidas).
async function pedir(ruta, opciones = {}, conToken = false) {
    const headers = { ...(opciones.headers || {}) };

    if (conToken) {
        const sesion = obtenerSesion();
        if (!sesion) throw crearError('Inicia sesión para continuar', 401);
        headers.Authorization = `Bearer ${sesion.token}`;
    }

    const respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers });

    let cuerpo = null;
    try {
        cuerpo = await respuesta.json();
    } catch {
        // la respuesta no traía JSON
    }

    if (!respuesta.ok) {
        // 401 con token = token vencido o inválido: se descarta la sesión
        if (conToken && respuesta.status === 401) cerrarSesion();
        throw crearError(cuerpo?.mensaje || `El servidor respondió ${respuesta.status}`, respuesta.status);
    }
    return cuerpo;
}

function enviarJSON(datos) {
    return {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    };
}

// El backend responde { ok, total, data: [...] }
async function pedirLista(ruta, conToken = false) {
    const cuerpo = await pedir(ruta, {}, conToken);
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

// ---------- Autenticación ----------

// POST /api/auth/register  { nombre, correo, password }
export async function registrarUsuario(nombre, correo, password) {
    if (USAR_DATOS_PRUEBA) return { id: 0, nombre, correo, rol: 'cliente' };
    const cuerpo = await pedir('/auth/register', enviarJSON({ nombre, correo, password }));
    return cuerpo.data;
}

// POST /api/auth/login  { correo, password }  ->  { token, usuario: { id, nombre, correo, rol, cliente_id } }
export async function iniciarSesion(correo, password) {
    if (USAR_DATOS_PRUEBA) {
        const usuario = { id: 0, nombre: 'Cliente de Prueba', correo, rol: 'cliente', cliente_id: 1 };
        guardarSesion('token-de-prueba', usuario);
        return usuario;
    }
    const cuerpo = await pedir('/auth/login', enviarJSON({ correo, password }));
    guardarSesion(cuerpo.token, cuerpo.usuario);
    return cuerpo.usuario;
}

// ---------- Catálogo y pedidos ----------

// GET /api/productos (público)
export async function obtenerProductos() {
    if (USAR_DATOS_PRUEBA) return PRODUCTOS_PRUEBA;
    const lista = await pedirLista('/productos');
    return lista.map(normalizarProducto);
}

// GET /api/pedidos?cliente_id=...  (requiere token; el backend hoy solo lo permite al rol admin)
export async function obtenerPedidos() {
    if (USAR_DATOS_PRUEBA) return PEDIDOS_PRUEBA;

    const sesion = obtenerSesion();
    if (!sesion) throw crearError('Inicia sesión para continuar', 401);

    const clienteId = sesion.usuario.cliente_id;
    const consulta = clienteId ? `?cliente_id=${encodeURIComponent(clienteId)}` : '';
    return pedirLista(`/pedidos${consulta}`, true);
}

// POST /api/pedidos  { cliente_id, items: [{ producto_id, cantidad }] }  (requiere token)
// "carrito" es la lista guardada en localStorage: [{ id, nombre, precio, cantidad }]
export async function crearPedido(carrito) {
    if (USAR_DATOS_PRUEBA) return { id: 0, folio: 'DAN-PRUEBA', estado: 'pendiente' };

    const sesion = obtenerSesion();
    if (!sesion) throw crearError('Inicia sesión para continuar', 401);

    // El backend pide cliente_id y lo toma del cuerpo; la cuenta debe tener uno asignado.
    const clienteId = sesion.usuario.cliente_id;
    if (!clienteId) {
        throw crearError('Tu cuenta todavía no está vinculada a un cliente, por eso no se puede registrar el pedido. Avísale al administrador.', 409);
    }

    const cuerpo = await pedir('/pedidos', enviarJSON({
        cliente_id: clienteId,
        items: carrito.map((p) => ({ producto_id: p.id, cantidad: p.cantidad }))
    }), true);
    return cuerpo.data;
}
