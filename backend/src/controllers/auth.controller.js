import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

function esCorreoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export async function registrarUsuario(req, res) {
  try {
    const { nombre, correo, password } = req.body ?? {};

    if (typeof nombre !== 'string' || nombre.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo nombre es obligatorio'
      });
    }

    if (typeof correo !== 'string' || !esCorreoValido(correo.trim().toLowerCase())) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo correo no tiene un formato válido'
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo password es obligatorio y debe tener al menos 6 caracteres'
      });
    }

    const correoLimpio = correo.trim().toLowerCase().slice(0, 150);
    const passwordHash = await bcrypt.hash(password, 10);

    const [resultado] = await pool.query(
      `INSERT INTO usuarios (nombre, correo, password_hash, rol)
       VALUES (?, ?, ?, 'cliente')`,
      [nombre.trim().slice(0, 120), correoLimpio, passwordHash]
    );

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente',
      data: {
        id: resultado.insertId,
        nombre: nombre.trim().slice(0, 120),
        correo: correoLimpio,
        rol: 'cliente'
      }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un usuario con ese correo'
      });
    }

    console.error('Error al registrar usuario:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al registrar el usuario'
    });
  }
}

export async function login(req, res) {
  try {
    const { correo, password } = req.body ?? {};

    if (typeof correo !== 'string' || typeof password !== 'string' || !correo.trim() || !password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Debes enviar correo y password'
      });
    }

    const correoLimpio = correo.trim().toLowerCase();
    const [rows] = await pool.query(
      `SELECT id, nombre, correo, password_hash, rol, cliente_id, activo
       FROM usuarios
       WHERE correo = ?
       LIMIT 1`,
      [correoLimpio]
    );

    const usuario = rows[0];
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales inválidas'
      });
    }

    const passwordCoincide = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordCoincide) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales inválidas'
      });
    }

    const payload = {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      cliente_id: usuario.cliente_id
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h'
    });

    return res.status(200).json({
      ok: true,
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: payload
    });
  } catch (error) {
    console.error('Error en login:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al iniciar sesión'
    });
  }
}