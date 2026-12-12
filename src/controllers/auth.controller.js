const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const grupoConexiones = require('../config/db');
const { obtenerDireccionPerfil } = require('../utils/direccion');

const ROLES_REGISTRO_PERMITIDOS = [2, 4, 5, 6];

async function registrarUsuario(peticion, respuesta) {
    const { email, nombre_user, contrasena, rut_user, telefono_user, id_rol } = peticion.body;

    if (![email, nombre_user, contrasena].every((v) => typeof v === 'string' && v.trim())) {
        return respuesta.status(400).json({
            error: 'Email, nombre y contraseña son obligatorios'
        });
    }

    const rolSolicitado =
        id_rol !== undefined && id_rol !== null && id_rol !== ''
            ? Number(id_rol)
            : 2;

    if ([1, 3].includes(rolSolicitado)) {
        return respuesta.status(403).json({
            error: 'El registro público solo permite Cliente; otros roles los asigna el Admin'
        });
    }

    if (!ROLES_REGISTRO_PERMITIDOS.includes(rolSolicitado)) {
        return respuesta.status(400).json({
            error: 'Rol inválido para registro público'
        });
    }

    const rutLimpio = typeof rut_user === 'string' ? rut_user.trim() : '';

    const emailLimpio = email.trim().toLowerCase();
    const nombreLimpio = nombre_user.trim();
    const rutFinal = rutLimpio || 'Sin RUT';
    const telefonoFinal =
        typeof telefono_user === 'string' && telefono_user.trim()
            ? telefono_user.trim()
            : 'Sin teléfono';

    try {
        const rondasSal = 10;
        const hashContrasena = await bcrypt.hash(contrasena, rondasSal);

        const consultaSql = `
            INSERT INTO users (email, nombre_user, hash_contrasena, rut_user, telefono_user, id_rol)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id_user, email, nombre_user, rut_user, telefono_user, id_rol;
        `;

        const resultado = await grupoConexiones.query(consultaSql, [
            emailLimpio,
            nombreLimpio,
            hashContrasena,
            rutFinal,
            telefonoFinal,
            rolSolicitado
        ]);

        const nuevoUsuario = resultado.rows[0];

        respuesta.status(201).json({
            mensaje: 'Usuario registrado exitosamente',
            usuario: {
                ...nuevoUsuario,
                nombre: nuevoUsuario.nombre_user,
                rol: nuevoUsuario.id_rol,
                nombre_rol: ({ 2: 'Cliente', 4: 'Estudiante', 5: 'Docente', 6: 'UTP' }[nuevoUsuario.id_rol] || 'Cliente')
            }
        });
    } catch (error) {
        console.error('Error en registro:', error.message);
        if (error.code === '23505') {
            return respuesta.status(409).json({
                error: 'El correo o RUT ya se encuentran registrados'
            });
        }
        respuesta.status(500).json({ error: 'Error interno al registrar usuario' });
    }
}

async function iniciarSesion(peticion, respuesta) {
    const { email, contrasena } = peticion.body;

    if (typeof email !== 'string' || typeof contrasena !== 'string' || !email || !contrasena) {
        return respuesta.status(400).json({ error: 'Email y contraseña son obligatorios' });
    }

    try {
        const resultado = await grupoConexiones.query(
            `SELECT u.id_user, u.email, u.nombre_user, u.hash_contrasena,
                    u.rut_user, u.telefono_user, u.id_rol, u.activo, r.nombre_rol
             FROM users u
             LEFT JOIN roles r ON u.id_rol = r.id_rol
             WHERE LOWER(u.email) = LOWER($1)`,
            [email.trim()]
        );

        if (resultado.rows.length === 0) {
            return respuesta.status(401).json({ error: 'Credenciales inválidas' });
        }

        const usuario = resultado.rows[0]; if (usuario.activo === false) return respuesta.status(403).json({ error: "Cuenta desactivada" });
        const claveValida = await bcrypt.compare(contrasena, usuario.hash_contrasena);

        if (!claveValida) {
            return respuesta.status(401).json({ error: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            {
                id_user: usuario.id_user,
                id_rol: usuario.id_rol, activo: usuario.activo,
                nombre_rol: usuario.nombre_rol,
                email: usuario.email
            },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        respuesta.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id_user: usuario.id_user,
                email: usuario.email,
                nombre_user: usuario.nombre_user,
                nombre: usuario.nombre_user,
                rut_user: usuario.rut_user,
                telefono_user: usuario.telefono_user,
                id_rol: usuario.id_rol,
                rol: usuario.id_rol,
                nombre_rol: usuario.nombre_rol
            }
        });
    } catch (error) {
        console.error('Error en inicio de sesión:', error.message);
        respuesta.status(500).json({ error: 'Error interno durante el inicio de sesión' });
    }
}

async function obtenerPerfil(peticion, respuesta) {
    try {
        const idUser = peticion.usuario?.id_user;
        if (!idUser) {
            return respuesta.status(401).json({ error: 'Token inválido' });
        }

        const resultado = await grupoConexiones.query(
            `SELECT u.id_user, u.email, u.nombre_user, u.rut_user,
                    u.telefono_user, u.fecha_registro, u.id_rol, u.activo, r.nombre_rol
             FROM users u
             LEFT JOIN roles r ON u.id_rol = r.id_rol
             WHERE u.id_user = $1`,
            [idUser]
        );

        if (resultado.rows.length === 0) {
            return respuesta.status(404).json({ error: 'Usuario no encontrado' });
        }

        const u = resultado.rows[0]; if (u.activo === false) return respuesta.status(403).json({ error: "Cuenta desactivada" });
        respuesta.status(200).json({
            usuario: {
                ...u,
                direccion: await obtenerDireccionPerfil(grupoConexiones, u.id_user),
                nombre: u.nombre_user,
                rol: u.id_rol
            }
        });
    } catch (error) {
        console.error('Error al obtener perfil:', error.message);
        respuesta.status(500).json({ error: 'Error interno al verificar sesión' });
    }
}

module.exports = { registrarUsuario, iniciarSesion, obtenerPerfil };