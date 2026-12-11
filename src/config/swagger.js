const texto = (example) => ({ type: 'string', example });
const entero = (example) => ({ type: 'integer', example });
const numero = (example) => ({ type: 'number', example });
const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const lista = (nombre) => ({ type: 'array', items: ref(nombre) });
const objeto = (properties, required) => ({ type: 'object', ...(required && { required }), properties });
const json = (schema) => ({ content: { 'application/json': { schema } } });
const parametroId = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };

const CODIGOS = {
  400: 'Datos inválidos',
  401: 'Sin token, token inválido o expirado',
  403: 'Sin permiso o cuenta desactivada',
  404: 'No encontrado',
  409: 'Conflicto',
  500: 'Error interno'
};

const operacion = (tag, summary, { acceso = null, conId = false, body, ok = [200, 'OK'], schema, errores = [] } = {}) => {
  const codigos = [...new Set([...(acceso ? [401, 403] : []), ...errores, 500])].sort();
  return {
    tags: [tag],
    summary,
    ...(acceso && { description: `Acceso: ${acceso}.`, security: [{ bearerAuth: [] }] }),
    ...(conId && { parameters: [parametroId] }),
    ...(body && { requestBody: { required: true, ...json(body) } }),
    responses: {
      [ok[0]]: { description: ok[1], ...(schema && json(schema)) },
      ...Object.fromEntries(codigos.map((c) => [c, { description: CODIGOS[c] }]))
    }
  };
};

const SESION = 'cualquier usuario autenticado';
const ADMIN = 'Administrador';
const GESTION = 'Administrador o Vendedor';
const PROPIO = 'el propio usuario o un Administrador';

const credenciales = { email: texto('cliente@eltarugo.cl'), contrasena: texto('MiClave123') };
const datosUsuario = {
  nombre_user: texto('Juan Pérez'),
  email: texto('juan@email.cl'),
  telefono_user: texto('+56912345678'),
  direccion: texto('Casa, Los Montes 1232, Puente Alto, 8150000'),
  contrasena: texto('MiClave123')
};

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'API Ferretería El Tarugo',
    version: '1.4.0',
    description:
      'API REST de Ferretería El Tarugo. Roles: 1 Administrador, 2 Cliente, 3 Contratista, 4 Vendedor. El token JWT dura 2 horas.'
  },
  servers: [
    { url: '/api/v1', description: 'Servidor actual (v1)' },
    { url: '/api', description: 'Compatibilidad /api' }
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Usuario: objeto({
        id_user: entero(10),
        email: texto('contratista@eltarugo.cl'),
        nombre_user: texto('Constructora Norte Ltda'),
        rut_user: texto('76.333.333-3'),
        telefono_user: texto('+56933333333'),
        fecha_registro: { type: 'string', format: 'date-time' },
        id_rol: entero(3),
        activo: { type: 'boolean' },
        direccion: { type: 'string', nullable: true, description: 'Solo en /auth/me y GET /usuarios/{id}' }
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
      Categoria: objeto({ id_categoria: entero(2), nombre_categoria: texto('Herramientas'), cantidad_productos: entero(2) }),
      PedidoInput: objeto({
        items: { type: 'array', items: objeto({ id_producto: entero(1), cantidad: entero(2) }, ['id_producto', 'cantidad']) },
        direccion: texto('Casa, Santa Adriana 1234, San Bernardo'),
        tipo_documento: { type: 'string', enum: ['Boleta', 'Factura'], default: 'Boleta' },
        metodo_pago: texto('Transferencia')
      }, ['items', 'direccion']),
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
        metodo_pago: texto('Transferencia'),
        estado_pago: texto('Aprobado'),
        codigo_transaccion: texto('TRX-ORD-9F3A21BC'),
        items: {
          type: 'array',
          items: objeto({
            id_producto: entero(1),
            nombre_producto: texto('Cemento Especial 25 kg'),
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
      post: operacion('Autenticación', 'Registro público (el servidor asigna siempre el rol Cliente; pedir otro rol responde 403)', {
        body: objeto(
          { nombre_user: datosUsuario.nombre_user, ...credenciales, rut_user: texto('12.345.678-9'), telefono_user: datosUsuario.telefono_user },
          ['nombre_user', 'email', 'contrasena']
        ),
        ok: [201, 'Usuario registrado'],
        errores: [400, 403, 409]
      })
    },
    '/auth/login': {
      post: operacion('Autenticación', 'Iniciar sesión y obtener token', {
        body: objeto(credenciales, ['email', 'contrasena']),
        ok: [200, 'Devuelve token y usuario'],
        errores: [400, 401, 403]
      })
    },
    '/auth/me': {
      get: operacion('Autenticación', 'Perfil del usuario autenticado', {
        acceso: SESION, schema: objeto({ usuario: ref('Usuario') }), errores: [404]
      })
    },
    '/usuarios': {
      get: operacion('Usuarios', 'Listar usuarios', { acceso: ADMIN, schema: lista('Usuario') }),
      post: operacion('Usuarios', 'Crear usuario (sin contraseña, se devuelve una temporal)', {
        acceso: ADMIN,
        body: objeto({ ...datosUsuario, rut_user: texto('8.337.523-4'), id_rol: entero(3) }, ['nombre_user', 'email', 'rut_user']),
        ok: [201, 'Usuario creado'],
        errores: [400, 409]
      })
    },
    '/usuarios/{id}': {
      get: operacion('Usuarios', 'Obtener un usuario por ID', {
        acceso: PROPIO, conId: true, schema: ref('Usuario'), errores: [400, 404]
      }),
      put: operacion('Usuarios', 'Actualizar usuario (id_rol y activo solo los cambia un Administrador)', {
        acceso: PROPIO, conId: true,
        body: objeto({ ...datosUsuario, id_rol: entero(3), activo: { type: 'boolean' } }),
        errores: [400, 404, 409]
      }),
      delete: operacion('Usuarios', 'Eliminar usuario sin pedidos asociados', {
        acceso: PROPIO, conId: true, errores: [400, 404, 409]
      })
    },
    '/categorias': {
      get: operacion('Categorías', 'Listar categorías con cantidad de productos', { schema: lista('Categoria') }),
      post: operacion('Categorías', 'Crear categoría', {
        acceso: ADMIN, body: objeto({ nombre_categoria: texto('Pinturas') }, ['nombre_categoria']),
        ok: [201, 'Categoría creada'], errores: [400, 409]
      })
    },
    '/categorias/{id}': {
      put: operacion('Categorías', 'Renombrar categoría', {
        acceso: ADMIN, conId: true, body: objeto({ nombre_categoria: texto('Pinturas') }, ['nombre_categoria']),
        errores: [400, 404, 409]
      }),
      delete: operacion('Categorías', 'Eliminar categoría sin productos', { acceso: ADMIN, conId: true, errores: [400, 404, 409] })
    },
    '/productos': {
      get: operacion('Catálogo', 'Listar productos', { schema: lista('Producto') }),
      post: operacion('Catálogo', 'Crear producto (nombre y precio obligatorios)', {
        acceso: GESTION, body: ref('ProductoInput'), ok: [201, 'Producto creado'], errores: [400, 409]
      })
    },
    '/productos/criticos': {
      get: operacion('Catálogo', 'Ítems críticos (stock menor o igual al mínimo)', { acceso: GESTION, schema: lista('Producto') })
    },
    '/productos/{id}': {
      get: operacion('Catálogo', 'Detalle de un producto', { conId: true, schema: ref('Producto'), errores: [400, 404] }),
      put: operacion('Catálogo', 'Actualizar producto', {
        acceso: GESTION, conId: true, body: ref('ProductoInput'), errores: [400, 404, 409]
      }),
      delete: operacion('Catálogo', 'Eliminar producto sin pedidos asociados', { acceso: ADMIN, conId: true, errores: [400, 404, 409] })
    },
    '/pedidos': {
      post: operacion('Pedidos', 'Crear pedido (descuenta stock, 10% a Contratista; 409 si falta stock)', {
        acceso: `${SESION}; Factura solo Contratista o Administrador`,
        body: ref('PedidoInput'), ok: [201, 'Pedido registrado'], errores: [400, 409]
      }),
      get: operacion('Pedidos', 'Listar todos los pedidos', { acceso: GESTION, schema: lista('Pedido') })
    },
    '/pedidos/mis-pedidos': {
      get: operacion('Pedidos', 'Historial de pedidos del usuario autenticado', { acceso: SESION, schema: lista('Pedido') })
    },
    '/pedidos/reportes': {
      get: operacion('Pedidos', 'Resumen de ventas, pedidos por estado y más vendidos', { acceso: GESTION })
    },
    '/pedidos/{id}': {
      get: operacion('Pedidos', 'Detalle de un pedido (datos del comprobante)', {
        acceso: 'dueño del pedido, Administrador o Vendedor', conId: true, schema: ref('Pedido'), errores: [400, 404]
      })
    },
    '/pedidos/{id}/estado': {
      patch: operacion(
        'Pedidos',
        'Cambiar estado. En preparación → Enviado/Entregado/Cancelado; Enviado → Entregado/Cancelado; Entregado y Cancelado son finales. Cancelar repone stock.',
        {
          acceso: GESTION, conId: true,
          body: objeto({ estado: { type: 'string', enum: ['En preparación', 'Enviado', 'Entregado', 'Cancelado'] } }, ['estado']),
          errores: [400, 404, 409]
        }
      )
    }
  }
};

module.exports = swaggerDocument;
