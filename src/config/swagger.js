const texto = (example) => ({ type: 'string', example });
const entero = (example) => ({ type: 'integer', example });
const numero = (example) => ({ type: 'number', example });
const booleano = (example) => ({ type: 'boolean', example });
const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const lista = (nombre) => ({ type: 'array', items: ref(nombre) });
const objeto = (properties, required) => ({ type: 'object', ...(required && { required }), properties });
const json = (schema) => ({ content: { 'application/json': { schema } } });

const parametroId = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const parametroIdUser = { name: 'id_user', in: 'path', required: true, schema: { type: 'integer' } };

const CODIGOS = {
  400: 'Datos inválidos o campos obligatorios faltantes',
  401: 'Sin token, token inválido o expirado',
  403: 'Sin permiso, rol no permitido o cuenta desactivada',
  404: 'Recurso no encontrado',
  409: 'Conflicto (registro duplicado o transición no permitida)',
  500: 'Error interno del servidor'
};

const operacion = (
  tag,
  summary,
  { acceso = null, conId = false, paramCustom = null, body, ok = [200, 'OK'], schema, errores = [] } = {}
) => {
  const codigos = [...new Set([...(acceso ? [401, 403] : []), ...errores, 500])].sort();
  const parameters = paramCustom ? [paramCustom] : conId ? [parametroId] : undefined;

  return {
    tags: [tag],
    summary,
    ...(acceso && { description: `Acceso: ${acceso}.`, security: [{ bearerAuth: [] }] }),
    ...(parameters && { parameters }),
    ...(body && { requestBody: { required: true, ...json(body) } }),
    responses: {
      [ok[0]]: { description: ok[1], ...(schema && json(schema)) },
      ...Object.fromEntries(codigos.map((c) => [c, { description: CODIGOS[c] }]))
    }
  };
};

const SESION = 'cualquier usuario autenticado';
const ADMIN = 'Administrador (rol 1)';
const GESTION = 'Administrador o Vendedor (roles 1, 7)';
const PROPIO = 'el propio usuario o un Administrador';

const credenciales = {
  email: texto('estudiante@mpaz.cl'),
  contrasena: texto('MiClave123')
};

const datosUsuario = {
  nombre_user: texto('Camila Soto'),
  email: texto('camila@mpaz.cl'),
  telefono_user: texto('+56912345678'),
  direccion: texto('Casa, Los Montes 1232, Puente Alto, 8150000'),
  contrasena: texto('MiClave123')
};

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'API REST — ElTarugoWEB y MpazPro',
    version: '2.0.0',
    description:
      'API REST unificada en Node.js + Express + PostgreSQL (AWS). Roles: 1 Administrador, 2 Cliente, 3 Contratista, 4 Estudiante, 5 Docente, 6 UTP (roles 4 a 6 pertenecen a la app Mpaz), 7 Vendedor. El token JWT expira en 2 horas.'
  },
  servers: [
    { url: '/api/v1', description: 'Servidor actual (v1)' },
    { url: '/api', description: 'Compatibilidad /api' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      Usuario: objeto({
        id_user: entero(10),
        email: texto('camila@mpaz.cl'),
        nombre_user: texto('Camila Soto'),
        nombre: texto('Camila Soto'),
        rut_user: texto('19.333.333-3'),
        telefono_user: texto('+56933333333'),
        fecha_registro: { type: 'string', format: 'date-time' },
        id_rol: entero(4),
        rol: entero(4),
        nombre_rol: texto('Estudiante'),
        activo: booleano(true),
        direccion: { type: 'string', nullable: true, description: 'Incluido en GET /auth/me y GET /usuarios/{id}' }
      }),
      UsuarioSesion: {
        ...objeto({
          id_user: entero(10),
          email: texto('camila@mpaz.cl'),
          nombre_user: texto('Camila Soto'),
          nombre: texto('Camila Soto'),
          rut_user: texto('19.333.333-3'),
          telefono_user: texto('+56933333333'),
          id_rol: entero(4),
          rol: entero(4),
          nombre_rol: texto('Estudiante')
        }),
        description: '`nombre` y `rol` (id numérico) se mantienen por compatibilidad: MpazPro los lee del login.'
      },
      LoginResponse: objeto({
        mensaje: texto('Inicio de sesión exitoso'),
        token: texto('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'),
        usuario: ref('UsuarioSesion')
      }),
      AjustesUsuario: {
        ...objeto({
          mascota: texto('CUY'),
          nombreMascota: texto('Bruno'),
          fiestaSeleccionada: texto('FIESTAS_PATRIAS'),
          estiloTraje: texto('MASCULINO'),
          vestirSoloEnFiesta: booleano(true),
          gorroPuesto: booleano(true),
          poleraPuesta: booleano(true),
          zapatosPuestos: booleano(true),
          lecturaVozAlta: booleano(true),
          comandosVoz: booleano(true),
          recordatorioEstudio: booleano(false),
          escalaTexto: numero(1.0),
          tema: { type: 'string', enum: ['NORMAL', 'OSCURO', 'CONTRASTE', 'INVERTIDO'], example: 'NORMAL' },
          filtroColor: {
            type: 'string',
            enum: ['SIN_FILTRO', 'ROJO_VERDE', 'AZUL_AMARILLO', 'GRISES'],
            example: 'SIN_FILTRO'
          },
          subtitulosYSenas: booleano(true),
          avisosVibracionYLuz: booleano(true),
          colorFondoPersonalizado: { type: 'integer', nullable: true, description: 'Color ARGB' },
          colorLenguaje: { type: 'integer', nullable: true },
          colorMatematicas: { type: 'integer', nullable: true },
          colorHistoria: { type: 'integer', nullable: true },
          colorCiencias: { type: 'integer', nullable: true },
          audioAlIngresar: booleano(false),
          tocaYEscucha: booleano(false),
          vozEstiloLoquendo: booleano(true),
          filtroMiopia: booleano(false),
          filtroAutismo: booleano(false)
        }),
        additionalProperties: true,
        description: 'El backend guarda el JSON tal cual (JSONB). Estos son los campos que envía MpazPro.'
      },
      ImagenPerfilInput: objeto(
        {
          id_user: entero(10),
          imagen_base64: texto('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...'),
          mime_type: texto('image/jpeg')
        },
        ['id_user', 'imagen_base64']
      ),
      ImagenPerfil: objeto({
        id_user: entero(10),
        imagen_base64: texto('/9j/4AAQSkZJRgABAQAAAQ...'),
        mime_type: texto('image/jpeg')
      }),
      MedallaInput: objeto(
        {
          id_user: entero(10),
          materia: texto('HISTORIA'),
          numero_leccion: entero(1),
          id_pokemon: entero(25),
          nombre_pokemon: texto('pikachu')
        },
        ['id_user', 'materia', 'numero_leccion', 'id_pokemon', 'nombre_pokemon']
      ),
      Medalla: objeto({
        id_medalla: entero(1),
        id_user: entero(10),
        materia: texto('HISTORIA'),
        numero_leccion: entero(1),
        id_pokemon: entero(25),
        nombre_pokemon: texto('pikachu'),
        fecha_obtencion: { type: 'string', format: 'date-time' }
      }),
      Producto: objeto({
        id: entero(1),
        codigo: texto('MAT001'),
        id_categoria: entero(1),
        categoria: texto('Materiales'),
        id_subcategoria: entero(1),
        subcategoria: texto('Obra Gruesa'),
        nombre: texto('Cemento Especial 25 kg'),
        descripcion: texto('Saco de cemento multipropósito'),
        marca: texto('Melón'),
        unidad: texto('saco'),
        preciocompra: texto('3800.00'),
        precio: texto('5490.00'),
        precioventa: texto('5490.00'),
        stock: entero(60),
        stockminimo: entero(15),
        imagen: { type: 'string', nullable: true }
      }),
      ProductoInput: objeto({
        codigo: texto('HER010'),
        nombre: texto('Taladro Percutor 650W'),
        precio: numero(45990),
        preciocompra: numero(30000),
        stock: entero(10),
        stockminimo: entero(5),
        id_categoria: entero(2),
        subcategoria: entero(2),
        descripcion: texto('Velocidad variable'),
        marca: texto('Makita'),
        unidad: texto('unidad'),
        imagen: texto('/img/productos/taladro.webp')
      }),
      Categoria: objeto({
        id_categoria: entero(2),
        nombre_categoria: texto('Herramientas'),
        cantidad_productos: entero(2)
      }),
      PedidoInput: objeto(
        {
          items: {
            type: 'array',
            items: objeto({ id_producto: entero(1), cantidad: entero(2) }, ['id_producto', 'cantidad'])
          },
          direccion: texto('Casa, Santa Adriana 1234, San Bernardo'),
          tipo_documento: { type: 'string', enum: ['Boleta', 'Factura'], default: 'Boleta' },
          metodo_pago: texto('Transferencia')
        },
        ['items', 'direccion']
      ),
      Pedido: objeto({
        id_pedido: entero(1),
        numero_orden: texto('ORD-9F3A21BC'),
        fecha_pedido: { type: 'string', format: 'date-time' },
        estado: texto('En preparación'),
        tipo_documento: texto('Boleta'),
        subtotal: texto('10980.00'),
        descuento_aplicado: texto('0.00'),
        costo_envio: texto('0.00'),
        total: texto('10980.00'),
        id_user: entero(9),
        nombre_user: texto('Cliente Prueba'),
        email: texto('cliente@eltarugo.cl'),
        rut_user: texto('22.222.222-2'),
        telefono_user: texto('+56922222222'),
        id_rol: entero(2),
        nombre_rol: texto('Cliente'),
        dir_alias: texto('Casa'),
        dir_numero: texto('Santa Adriana 1234'),
        dir_comuna: texto('San Bernardo'),
        metodo_pago: texto('Transferencia'),
        estado_pago: texto('Aprobado'),
        codigo_transaccion: texto('TRX-ORD-9F3A21BC'),
        items: {
          type: 'array',
          items: objeto({
            id_detalle: entero(1),
            id_pedido: entero(1),
            id_producto: entero(1),
            codigo: texto('MAT001'),
            nombre_producto: texto('Cemento Especial 25 kg'),
            marca: texto('Melón'),
            unidad: texto('saco'),
            imagen: { type: 'string', nullable: true },
            cantidad: entero(2),
            precio_unitario_historico: texto('5490.00'),
            subtotal_linea: texto('10980.00')
          })
        }
      })
    }
  },
  paths: {
    '/auth/registro': {
      post: operacion(
        'Autenticación',
        'Registro público (permite roles 2: Cliente, 4: Estudiante, 5: Docente, 6: UTP; roles 1 y 3 devuelven 403)',
        {
          body: objeto(
            {
              nombre_user: datosUsuario.nombre_user,
              ...credenciales,
              rut_user: texto('12.345.678-9'),
              telefono_user: datosUsuario.telefono_user,
              id_rol: entero(4)
            },
            ['nombre_user', 'email', 'contrasena']
          ),
          ok: [201, 'Usuario registrado exitosamente'],
          schema: objeto({ mensaje: texto('Usuario registrado exitosamente'), usuario: ref('Usuario') }),
          errores: [400, 403, 409]
        }
      )
    },
    '/auth/login': {
      post: operacion('Autenticación', 'Iniciar sesión y obtener token JWT', {
        body: objeto(credenciales, ['email', 'contrasena']),
        ok: [200, 'Devuelve token y datos del usuario'],
        schema: ref('LoginResponse'),
        errores: [400, 401, 403]
      })
    },
    '/auth/me': {
      get: operacion('Autenticación', 'Obtener perfil del usuario autenticado', {
        acceso: SESION,
        schema: objeto({ usuario: ref('Usuario') }),
        errores: [404]
      })
    },

    '/usuarios': {
      get: operacion('Usuarios', 'Listar usuarios (roles 1,2,3 y 7)', {
        acceso: ADMIN,
        schema: lista('Usuario')
      }),
      post: operacion('Usuarios', 'Crear usuario (si no se envía contraseña, devuelve una temporal)', {
        acceso: ADMIN,
        body: objeto(
          { ...datosUsuario, rut_user: texto('8.337.523-4'), id_rol: entero(3) },
          ['nombre_user', 'email', 'rut_user']
        ),
        ok: [201, 'Usuario creado'],
        schema: objeto({
          mensaje: texto('Usuario creado exitosamente'),
          usuario: ref('Usuario'),
          contrasena_temporal: texto('a1b2c3d4')
        }),
        errores: [400, 409]
      })
    },
    '/usuarios/{id}': {
      get: operacion('Usuarios', 'Obtener un usuario por ID', {
        acceso: PROPIO,
        conId: true,
        schema: ref('Usuario'),
        errores: [400, 404]
      }),
      put: operacion('Usuarios', 'Actualizar usuario (id_rol y activo solo los modifica un Administrador)', {
        acceso: PROPIO,
        conId: true,
        body: objeto({ ...datosUsuario, id_rol: entero(3), activo: booleano(true) }),
        schema: objeto({ mensaje: texto('Usuario actualizado exitosamente'), usuario: ref('Usuario') }),
        errores: [400, 404, 409]
      }),
      delete: operacion('Usuarios', 'Eliminar usuario sin pedidos asociados (MpazPro lo usa para que el usuario elimine su propia cuenta)', {
        acceso: PROPIO,
        conId: true,
        errores: [400, 404, 409]
      })
    },

    '/usuarios/{id}/ajustes': {
      get: operacion('Accesibilidad y Perfil', 'Obtener configuración JSONB de accesibilidad del usuario', {
        conId: true,
        schema: ref('AjustesUsuario'),
        errores: [404]
      }),
      put: operacion('Accesibilidad y Perfil', 'Guardar o actualizar ajustes de accesibilidad (upsert JSONB)', {
        conId: true,
        body: ref('AjustesUsuario'),
        schema: ref('AjustesUsuario')
      })
    },

    '/user-img': {
      post: operacion('Accesibilidad y Perfil', 'Subir o actualizar foto de perfil en Base64 (límite 5 MB)', {
        body: ref('ImagenPerfilInput'),
        ok: [200, 'Imagen guardada'],
        schema: objeto({
          mensaje: texto('Imagen guardada'),
          data: objeto({ id_img: entero(1), id_user: entero(10), updated_at: { type: 'string', format: 'date-time' } })
        }),
        errores: [400]
      })
    },
    '/user-img/{id_user}': {
      get: operacion('Accesibilidad y Perfil', 'Obtener foto de perfil Base64 de un usuario', {
        paramCustom: parametroIdUser,
        schema: ref('ImagenPerfil'),
        errores: [404]
      })
    },
    '/contacto': {
      post: operacion('Contacto', 'Enviar mensaje desde el formulario de contacto (público)', {
        body: objeto(
          {
            nombre: texto('Camila Soto'),
            correo: texto('camila@correo.cl'),
            asunto: texto('Consulta general'),
            mensaje: texto('Necesito cotizar cemento')
          },
          ['nombre', 'correo', 'mensaje']
        ),
        ok: [201, 'Mensaje recibido'],
        schema: objeto({
          mensaje: texto('Mensaje recibido correctamente. Te responderemos a la brevedad.'),
          data: objeto({
            id_mensaje: entero(1),
            nombre: texto('Camila Soto'),
            correo: texto('camila@correo.cl'),
            asunto: texto('Consulta general'),
            mensaje: texto('Necesito cotizar cemento'),
            fecha_envio: { type: 'string', format: 'date-time' }
          })
        }),
        errores: [400]
      })
    },

    '/medallas/{id_user}': {
      get: operacion('Gamificación y Medallas', 'Listar medallas Pokémon desbloqueadas por usuario', {
        paramCustom: parametroIdUser,
        schema: lista('Medalla')
      })
    },
    '/medallas/desbloquear': {
      post: operacion('Gamificación y Medallas', 'Registrar medalla desbloqueada al completar lección (idempotente)', {
        body: ref('MedallaInput'),
        ok: [201, 'Medalla desbloqueada (200 con nueva=false si ya existía)'],
        schema: objeto({ nueva: booleano(true), medalla: ref('Medalla') }),
        errores: [400]
      })
    },

    '/categorias': {
      get: operacion('Categorías', 'Listar categorías con cantidad de productos', { schema: lista('Categoria') }),
      post: operacion('Categorías', 'Crear categoría', {
        acceso: ADMIN,
        body: objeto({ nombre_categoria: texto('Pinturas') }, ['nombre_categoria']),
        ok: [201, 'Categoría creada'],
        errores: [400, 409]
      })
    },
    '/categorias/{id}': {
      put: operacion('Categorías', 'Renombrar categoría', {
        acceso: ADMIN,
        conId: true,
        body: objeto({ nombre_categoria: texto('Pinturas') }, ['nombre_categoria']),
        errores: [400, 404, 409]
      }),
      delete: operacion('Categorías', 'Eliminar categoría sin productos', {
        acceso: ADMIN,
        conId: true,
        errores: [400, 404, 409]
      })
    },

    '/productos': {
      get: operacion('Catálogo', 'Listar productos', { schema: lista('Producto') }),
      post: operacion('Catálogo', 'Crear producto (nombre y precio obligatorios)', {
        acceso: GESTION,
        body: ref('ProductoInput'),
        ok: [201, 'Producto creado'],
        errores: [400, 409]
      })
    },
    '/productos/criticos': {
      get: operacion('Catálogo', 'Ítems críticos (stock menor o igual al mínimo)', {
        acceso: GESTION,
        schema: lista('Producto')
      })
    },
    '/productos/{id}': {
      get: operacion('Catálogo', 'Detalle de un producto', {
        conId: true,
        schema: ref('Producto'),
        errores: [400, 404]
      }),
      put: operacion('Catálogo', 'Actualizar producto', {
        acceso: GESTION,
        conId: true,
        body: ref('ProductoInput'),
        errores: [400, 404, 409]
      }),
      delete: operacion('Catálogo', 'Eliminar producto sin pedidos asociados', {
        acceso: ADMIN,
        conId: true,
        errores: [400, 404, 409]
      })
    },

    '/pedidos': {
      post: operacion('Pedidos', 'Crear pedido (descuenta stock, 10% a Contratista; 409 si falta stock)', {
        acceso: `${SESION}; Factura solo Contratista o Administrador`,
        body: ref('PedidoInput'),
        ok: [201, 'Pedido registrado'],
        errores: [400, 409]
      }),
      get: operacion('Pedidos', 'Listar todos los pedidos', {
        acceso: GESTION,
        schema: lista('Pedido')
      })
    },
    '/pedidos/mis-pedidos': {
      get: operacion('Pedidos', 'Historial de pedidos del usuario autenticado', {
        acceso: SESION,
        schema: lista('Pedido')
      })
    },
    '/pedidos/reportes': {
      get: operacion('Pedidos', 'Resumen de ventas, pedidos por estado y más vendidos', {
        acceso: GESTION
      })
    },
    '/pedidos/{id}': {
      get: operacion('Pedidos', 'Detalle de un pedido (datos del comprobante)', {
        acceso: 'dueño del pedido, Administrador o Vendedor',
        conId: true,
        schema: ref('Pedido'),
        errores: [400, 404]
      })
    },
    '/pedidos/{id}/estado': {
      patch: operacion(
        'Pedidos',
        'Cambiar estado. En preparación → Enviado/Entregado/Cancelado; Enviado → Entregado/Cancelado; Entregado y Cancelado son finales. Cancelar repone stock.',
        {
          acceso: GESTION,
          conId: true,
          body: objeto(
            { estado: { type: 'string', enum: ['En preparación', 'Enviado', 'Entregado', 'Cancelado'] } },
            ['estado']
          ),
          schema: objeto({
            mensaje: texto('Estado actualizado correctamente'),
            pedido: objeto({ id_pedido: entero(1), numero_orden: texto('ORD-9F3A21BC'), estado: texto('Enviado') })
          }),
          errores: [400, 404, 409]
        }
      )
    }
  }
};

module.exports = swaggerDocument;