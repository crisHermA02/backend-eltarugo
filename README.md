## Backend de Web Ferretería El Tarugo

API REST desarrollada para gestionar la tienda online y el panel administrativo de **Ferretería El Tarugo**, conectada a una base de datos relacional en PostgreSQL.

### Repositorio del Frontend
- https://github.com/crisHermA02/Ferreteria-ElTarugo

### Tablas implementadas en la base de datos
<img width="2550" height="2666" alt="Diagrama_ER_de_El_Tarugo" src="https://github.com/user-attachments/assets/8e41e480-4f7c-475c-82bb-5462c3ad470f" />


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
   ```
2. Reconstruir la base de datos (vacía) con los scripts versionados:
   ```bash
   createdb tarugo
   psql -d tarugo -v ON_ERROR_STOP=1 -f database/schema.sql
   psql -d tarugo -v ON_ERROR_STOP=1 -f database/seed.sql
   ```
   El seed solo contiene datos de prueba. Si la base **ya existe**, ejecutar únicamente `database/migracion_001.sql`.
3. Crear el archivo `.env`:
   ```
   DB_HOST=
   DB_PORT=5432
   DB_NAME=
   DB_USER=
   DB_PASSWORD=
   JWT_SECRET=
   PUERTO=3000
   ```
4. Iniciar la API:
   ```bash
   npm start
   ```

### Reglas de negocio
- El registro público siempre crea cuentas **Cliente**; solo un Administrador cambia roles.
- Un pedido sin stock suficiente responde **409**.
- Estados: `En preparación` → `Enviado` / `Entregado` / `Cancelado`; `Enviado` → `Entregado` / `Cancelado`. `Entregado` y `Cancelado` son finales.
- Al cancelar un pedido se repone el stock.
- Un cambio de rol o la desactivación de una cuenta se aplica de inmediato.

### Revisión de contraseñas compartidas
`database/verificar_hashes.sql` debe devolver 0 filas.

## Gestión de categorías

La API administra las categorías existentes en la tabla `categoria` de PostgreSQL (`id_categoria`, `nombre_categoria`). Los endpoints están disponibles bajo `/api/v1/categorias`:

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/categorias` | Público | Lista categorías y cantidad de productos asociados. |
| POST | `/categorias` | Administrador | Crea una categoría. Recibe `{ "nombre_categoria": "Herramientas" }`. |
| PUT | `/categorias/:id` | Administrador | Actualiza el nombre de una categoría. |
| DELETE | `/categorias/:id` | Administrador | Elimina una categoría únicamente si no tiene productos asociados. |

Los endpoints de escritura requieren `Authorization: Bearer <token>`. Los nombres duplicados (ignorando mayúsculas/minúsculas) se rechazan con HTTP 409. Para eliminar una categoría con productos, primero hay que reasignar esos productos a otra categoría.

### Nueva tabla: `mensajes_contacto`

Almacena los mensajes enviados desde el formulario de contacto del frontend a través del endpoint `POST /api/v1/contacto`.

| Columna | Tipo de dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id_mensaje` | `SERIAL` | `PRIMARY KEY` | Identificador único autoincremental del mensaje |
| `nombre` | `VARCHAR(100)` | `NOT NULL` | Nombre de quien envía el mensaje |
| `correo` | `VARCHAR(150)` | `NOT NULL` | Correo electrónico de contacto |
| `asunto` | `VARCHAR(150)` | Opcional (`'Consulta general'` por defecto) | Asunto o motivo de la consulta |
| `mensaje` | `TEXT` | `NOT NULL` | Contenido del mensaje enviado |
| `fecha_envio` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Fecha y hora de registro en la base de datos |
