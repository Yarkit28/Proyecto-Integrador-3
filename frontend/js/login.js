// Pantalla de inicio de sesión y registro (login.html).
import { iniciarSesion, registrarUsuario } from './api.js';
import { escaparHTML } from './carrito.js'; // también actualiza el contador del nav
import './sesion.js';

const PAGINAS_PERMITIDAS = ['index.html', 'carrito.html', 'pedido.html'];

const params = new URLSearchParams(window.location.search);

function irAlDestino() {
    const destino = params.get('volver');
    // Solo páginas propias, para no redirigir a sitios externos
    window.location.href = PAGINAS_PERMITIDAS.includes(destino) ? destino : 'index.html';
}

function mostrarMensaje(contenedor, texto, tipo = 'danger') {
    contenedor.innerHTML = `<div class="alert alert-${tipo}" role="alert">${escaparHTML(texto)}</div>`;
}

function textoDeError(error) {
    return error.status
        ? error.message // mensaje del backend: "Credenciales inválidas", "Ya existe un usuario…"
        : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
}

async function enviar(formulario, contenedorMensaje, accion) {
    const boton = formulario.querySelector('button[type="submit"]');
    const textoOriginal = boton.textContent;

    contenedorMensaje.innerHTML = '';
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Enviando...';

    try {
        await accion();
        irAlDestino();
    } catch (error) {
        console.error(error);
        mostrarMensaje(contenedorMensaje, textoDeError(error));
        boton.disabled = false;
        boton.textContent = textoOriginal;
    }
}

document.getElementById('form-login').addEventListener('submit', (evento) => {
    evento.preventDefault();
    const correo = document.getElementById('login-correo').value;
    const password = document.getElementById('login-password').value;

    enviar(evento.target, document.getElementById('mensaje-login'),
        () => iniciarSesion(correo, password));
});

document.getElementById('form-registro').addEventListener('submit', (evento) => {
    evento.preventDefault();
    const nombre = document.getElementById('registro-nombre').value;
    const correo = document.getElementById('registro-correo').value;
    const password = document.getElementById('registro-password').value;

    enviar(evento.target, document.getElementById('mensaje-registro'), async () => {
        await registrarUsuario(nombre, correo, password);
        await iniciarSesion(correo, password);
    });
});

// Avisos al llegar desde otra pantalla
const aviso = document.getElementById('aviso-login');
if (params.get('expirada')) {
    mostrarMensaje(aviso, 'Tu sesión venció. Inicia sesión de nuevo para continuar.', 'warning');
} else if (params.get('volver') === 'carrito.html') {
    mostrarMensaje(aviso, 'Inicia sesión o crea una cuenta para confirmar tu pedido. Tu carrito se conserva.', 'info');
}
