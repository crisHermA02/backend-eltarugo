## Backend de Web Ferretería El Tarugo

API REST desarrollada para gestionar la tienda online y el panel administrativo de **Ferretería El Tarugo**, conectada a una base de datos relacional en PostgreSQL.

### Repositorio del Frontend
- https://github.com/crisHermA02/Ferreteria-ElTarugo

### Tablas implementadas en la base de datos
<img width="649" height="839" alt="Esquema de tablas PostgreSQL" src="https://github.com/user-attachments/assets/9b82e968-cf13-4be9-9979-5ca8ee7ae211" />

### Stack tecnológico
- **Entorno y Framework:** Node.js con Express
- **Base de datos:** PostgreSQL (`pg` con transacciones atómicas para control de stock)
- **Seguridad:** JWT (`jsonwebtoken`), `bcrypt` y `cors`
- **Documentación:** Swagger UI (`swagger-ui-express`)
- **Despliegue:** AWS EC2 gestionado con PM2

## Documentación API (Swagger)
La documentación interactiva de todos los endpoints (Autenticación, Usuarios, Catálogo, Categorías y Pedidos) está disponible en:
- **Producción (EC2):** http://54.234.154.115:3000/api-docs/
- **Local:** http://localhost:3000/api-docs

<img width="1474" height="946" alt="{580CDECD-77DA-46CB-886A-A3DEB67E0BCF}" src="https://github.com/user-attachments/assets/10b88056-c253-4dd9-9f52-9e5ed3e16f52" />


### Estado del proyecto
| Estado | Módulo / Tarea | Descripción |
| :--- | :--- | :--- |
| **Hecho** | Base de datos relacional | Creación de tablas (`Rol`, `User`, `Categoria`, `Producto`, `Pedido`, `DetallePedido`, etc.) y relaciones en PostgreSQL |
| **Hecho** | Configuración del servidor | Express, CORS, manejo de JSON, middleware de errores y conexión con `pg` |
| **Hecho** | Autenticación (`/api/auth`) | Registro con `bcrypt`, validación de duplicados (email/RUT) y login con JWT |
| **Hecho** | Gestión de usuarios (`/api/usuarios`) | Endpoints protegidos por rol Administrador para listar (`GET`), crear (`POST`), actualizar (`PUT`) y eliminar (`DELETE`) |
| **Hecho** | Catálogo y categorías (`/api/productos`, `/api/categorias`) | Operaciones CRUD completas y control de inventario/ítems críticos en tiempo real |
| **Hecho** | Pedidos transaccionales (`/api/pedidos`) | Creación de órdenes con descuento atómico de stock, historial por usuario (`/mis-pedidos`) y cambio de estado |
| **Hecho** | Documentación con Swagger | Especificación OpenAPI 3.0 publicada en `/api-docs` |
| **Hecho** | Despliegue en producción | Servidor operativo en AWS EC2 con PM2 conectado al frontend en React + Vite |

### Instalación y ejecución local
1. Clonar el repositorio e instalar dependencias:
   ```bash
   npm install

### EJEMPLO DE .env:
- DB_HOST=
- DB_PORT=5432
- DB_NAME=
- DB_USER=
- DB_PASSWORD=
- JWT_SECRET=
- PUERTO=3000

## Gestión de categorías

La API administra las categorías existentes en la tabla `categoria` de PostgreSQL (`id_categoria`, `nombre_categoria`). Los endpoints están disponibles bajo `/api/v1/categorias`:

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/categorias` | Público | Lista categorías y cantidad de productos asociados. |
| POST | `/categorias` | Administrador | Crea una categoría. Recibe `{ "nombre_categoria": "Herramientas" }`. |
| PUT | `/categorias/:id` | Administrador | Actualiza el nombre de una categoría. |
| DELETE | `/categorias/:id` | Administrador | Elimina una categoría únicamente si no tiene productos asociados. |

Los endpoints de escritura requieren `Authorization: Bearer <token>`. Los nombres duplicados (ignorando mayúsculas/minúsculas) se rechazan con HTTP 409. Para eliminar una categoría con productos, primero hay que reasignar esos productos a otra categoría.
