import {
  obtenerClientes,
  obtenerClientePorId,
  crearCliente
} from '../models/clientes.model.js';

function validarIdEntero(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

function esCorreoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export async function listarClientes(req, res) {
  try {
    const { q } = req.query;
    const filtros = {};

    if (typeof q === 'string' && q.trim() !== '') {
      filtros.busqueda = q.trim();
    }

    const clientes = await obtenerClientes(filtros);

    return res.status(200).json({
      ok: true,
      total: clientes.length,
      data: clientes
    });
  } catch (error) {
    console.error('Error al listar clientes:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar los clientes'
    });
  }
}

export async function obtenerCliente(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del cliente debe ser un número entero positivo'
      });
    }

    const cliente = await obtenerClientePorId(id);
    if (!cliente) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Cliente no encontrado'
      });
    }

    return res.status(200).json({
      ok: true,
      data: cliente
    });
  } catch (error) {
    console.error('Error al obtener cliente por id:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar el cliente'
    });
  }
}

export async function registrarCliente(req, res) {
  try {
    const { nombre, correo, telefono, direccion } = req.body ?? {};

    if (typeof nombre !== 'string' || nombre.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo nombre es obligatorio y debe ser un texto no vacío'
      });
    }

    if (typeof correo !== 'string' || correo.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo correo es obligatorio y debe ser un texto no vacío'
      });
    }

    const correoLimpio = correo.trim().toLowerCase().slice(0, 150);
    if (!esCorreoValido(correoLimpio)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El formato del correo electrónico no es válido'
      });
    }

    const telefonoLimpio =
      typeof telefono === 'string' && telefono.trim() !== ''
        ? telefono.trim().slice(0, 25)
        : null;

    const direccionLimpia =
      typeof direccion === 'string' && direccion.trim() !== ''
        ? direccion.trim().slice(0, 255)
        : null;

    const clienteCreado = await crearCliente({
      nombre: nombre.trim().slice(0, 120),
      correo: correoLimpio,
      telefono: telefonoLimpio,
      direccion: direccionLimpia
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Cliente registrado correctamente',
      data: clienteCreado
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un cliente registrado con ese correo'
      });
    }

    console.error('Error al registrar cliente:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al registrar el cliente'
    });
  }
}