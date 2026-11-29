const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'API Ferretería El Tarugo',
    version: '1.2.0',
    description:
      'Documentación oficial de la API REST de Ferretería El Tarugo (Autenticación JWT, Usuarios, Catálogo CRUD, Categorías y Pedidos transaccionales en PostgreSQL).',
  },
  servers: [
    ...(process.env.URL_FRONTEND
      ? [{ url: `${process.env.URL_FRONTEND.replace(/\/$/, '')}/api`, description: 'Servidor EC2' }]
      : []),
    { url: 'http://localhost:3000/api', description: 'Servidor Local' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      UsuarioSeguro: {
        type: 'object',
        description: 'Representación pública del usuario (nunca incluye hash_contrasena)',
        properties: {
          id_user: { type: 'integer', example: 118 },
          email: { type: 'string', example: 'axios@email.com' },
          nombre_user: { type: 'string', example: 'Test axios' },
          rut_user: { type: 'string', example: '12.345.678-9' },
          telefono_user: { type: 'string', example: '+56912345678' },
          fecha_registro: { type: 'string', format: 'date', example: '2026-11-28' },
          id_rol: { type: 'integer', example: 2, description: '1: Administrador, 2: Cliente, 3: Contratista' },
        },
      },
      Producto: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 27 },
          nombre: { type: 'string', example: 'Nivel de burbuja 60 cm' },
          precio: { type: 'number', example: 10490 },
          precioAnterior: { type: 'number', nullable: true, example: null },
          stock: { type: 'integer', example: 15 },
          stockMinimo: { type: 'integer', example: 5 },
          categoria: { type: 'string', example: 'Herramientas' },
          imagen: { type: 'string', nullable: true, example: '/img/productos/nivel-60.webp' },
        },
      },
      ProductoInput: {
        type: 'object',
        required: ['nombre', 'precio'],
        properties: {
          nombre: { type: 'string', example: 'Taladro Percutor 650W' },
          precio: { type: 'number', example: 45990 },
          stock: { type: 'integer', example: 10 },
          stockMinimo: { type: 'integer', example: 5 },
          categoria: { type: 'string', example: 'Herramientas Eléctricas' },
          imagen: { type: 'string', nullable: true, example: '/img/productos/taladro.webp' },
        },
      },
      PedidoInput: {
        type: 'object',
        required: ['items'],
        properties: {
          tipo_documento: { type: 'string', enum: ['Boleta', 'Factura'], example: 'Boleta' },
          direccion: { type: 'string', example: 'Santa Adriana 1234, La Serena' },
          metodo_pago: { type: 'string', example: 'Webpay' },
          costo_envio: { type: 'number', example: 0 },
          descuento_aplicado: { type: 'number', example: 0 },
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id_producto', 'cantidad'],
              properties: {
                id_producto: { type: 'integer', example: 1 },
                cantidad: { type: 'integer', example: 2 },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión y obtener token JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'contrasena'],
                properties: {
                  email: { type: 'string', example: 'admin@eltarugo.cl' },
                  contrasena: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login exitoso (devuelve token JWT y perfil sin hash_contrasena)' },
          400: { description: 'Email y contraseña obligatorios' },
          401: { description: 'Credenciales inválidas' },
        },
      },
    },
    '/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registrar un nuevo usuario (contraseña hasheada con bcrypt y salt única)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre_user', 'email', 'contrasena', 'id_rol'],
                properties: {
                  nombre_user: { type: 'string', example: 'Juan Pérez' },
                  email: { type: 'string', example: 'juan@email.cl' },
                  contrasena: { type: 'string', example: '123456' },
                  rut_user: { type: 'string', example: '12.345.678-9' },
                  telefono_user: { type: 'string', example: '+56912345678' },
                  id_rol: { type: 'integer', example: 2 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Usuario registrado exitosamente' },
          409: { description: 'Correo o RUT ya se encuentran registrados' },
        },
      },
    },
    '/usuarios': {
      get: {
        tags: ['Usuarios'],
        summary: 'Obtener todos los usuarios (solo Administrador)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Lista de usuarios sin exposición de contraseña',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/UsuarioSeguro' } },
              },
            },
          },
          401: { description: 'Token inválido o ausente' },
          403: { description: 'Requiere rol Administrador' },
        },
      },
      post: {
        tags: ['Usuarios'],
        summary: 'Crear un nuevo usuario desde administración (genera clave temporal con hash único)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre_user', 'email', 'rut_user'],
                properties: {
                  nombre_user: { type: 'string', example: 'Raúl Cuevas' },
                  email: { type: 'string', example: 'raucuevas@cuevamail.cl' },
                  rut_user: { type: 'string', example: '8.337.523-4' },
                  telefono_user: { type: 'string', example: '+56912345678' },
                  id_rol: { type: 'integer', example: 2 },
                  direccion: { type: 'string', example: 'Los Montes, 1232, Lo Carro' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Usuario creado exitosamente' },
          400: { description: 'Nombre, correo y RUT son obligatorios' },
          409: { description: 'Correo o RUT ya registrado' },
        },
      },
    },
    '/usuarios/{id}': {
      put: {
        tags: ['Usuarios'],
        summary: 'Actualizar usuario por ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  nombre_user: { type: 'string' },
                  email: { type: 'string' },
                  telefono_user: { type: 'string' },
                  id_rol: { type: 'integer' },
                  direccion: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Usuario actualizado' },
          404: { description: 'Usuario no encontrado' },
        },
      },
      delete: {
        tags: ['Usuarios'],
        summary: 'Eliminar usuario por ID (solo Administrador)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Usuario eliminado' },
          404: { description: 'Usuario no encontrado' },
        },
      },
    },
    '/productos': {
      get: {
        tags: ['Catálogo'],
        summary: 'Listar todos los productos activos',
        responses: {
          200: {
            description: 'Listado completo de productos',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Producto' } },
              },
            },
          },
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crear producto (solo Administrador)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProductoInput' },
            },
          },
        },
        responses: {
          201: {
            description: 'Producto creado exitosamente',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Producto' },
              },
            },
          },
          400: { description: 'Datos inválidos' },
          403: { description: 'Requiere rol Administrador' },
        },
      },
    },
    '/productos/{id}': {
      get: {
        tags: ['Catálogo'],
        summary: 'Obtener detalle de un producto por ID',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: {
            description: 'Detalle del producto',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Producto' },
              },
            },
          },
          404: { description: 'Producto no encontrado' },
        },
      },
      put: {
        tags: ['Catálogo'],
        summary: 'Actualizar producto, stock o categoría por ID (solo Administrador)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProductoInput' },
            },
          },
        },
        responses: {
          200: { description: 'Producto actualizado exitosamente' },
          403: { description: 'Requiere rol Administrador' },
          404: { description: 'Producto no encontrado' },
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Eliminar o desactivar producto por ID (solo Administrador)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Producto eliminado exitosamente' },
          403: { description: 'Requiere rol Administrador' },
          404: { description: 'Producto no encontrado' },
        },
      },
    },
    '/categorias': {
      get: {
        tags: ['Categorías'],
        summary: 'Listar categorías y subcategorías',
        responses: {
          200: { description: 'Listado de categorías' },
        },
      },
    },
    '/pedidos': {
      post: {
        tags: ['Pedidos'],
        summary: 'Crear pedido transaccional (descuenta stock y registra pago)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PedidoInput' },
            },
          },
        },
        responses: {
          201: { description: 'Orden registrada en PostgreSQL' },
          400: { description: 'Stock insuficiente o datos inválidos' },
          401: { description: 'No autenticado' },
        },
      },
      get: {
        tags: ['Pedidos'],
        summary: 'Listar todas las órdenes (solo Administrador)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Listado global de pedidos con detalle y cliente' },
          403: { description: 'Requiere rol Administrador' },
        },
      },
    },
    '/pedidos/mis-pedidos': {
      get: {
        tags: ['Pedidos'],
        summary: 'Obtener historial de pedidos del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Pedidos del cliente' },
          401: { description: 'No autenticado' },
        },
      },
    },
    '/pedidos/{id}/estado': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Actualizar estado de una orden (solo Administrador)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['estado'],
                properties: {
                  estado: {
                    type: 'string',
                    enum: ['En preparación', 'Enviado', 'Entregado', 'Cancelado'],
                    example: 'Entregado',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Estado actualizado' },
          404: { description: 'Pedido no encontrado' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;