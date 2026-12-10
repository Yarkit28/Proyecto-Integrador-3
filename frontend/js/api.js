// Cambiar esta URL cuando el backend esté desplegado en Render
const API_URL = 'http://localhost:3000/api'; 

export async function obtenerProductos() {
    try {
        const respuesta = await fetch(`${API_URL}/productos`); // (Aún no existe esta ruta, pero la dejamos lista)
        if (!respuesta.ok) throw new Error('Error al obtener productos');
        return await respuesta.json();
    } catch (error) {
        console.error(error);
        return [];
    }
}
