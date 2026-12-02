# Laboratorio 14 — Componentes de una aplicación de comercio electrónico

| | |
|---|---|
| **Curso** | Desarrollo de Aplicaciones Empresariales (4-C24-A) |
| **Docente** | Michael Montgomery Rosell |
| **Alumno** | Guillermo Willard |
| **Sección** | A |
| **Semana** | 14 — Periodo 2026-2 |
| **Fecha** | 2 de diciembre de 2026 |
| **Repositorio** | https://github.com/willardguillermo/lab14-empresariales |

## 1. Qué se hizo

Se construyó una tienda en línea de punta a punta, en dos proyectos dentro del mismo repositorio:

- **`backend/`** — Django 6 + Django REST Framework. Parte del proyecto de la semana 13 (el catálogo `Product` y su carrito de sesión, que se conservan con sus 67 pruebas) y le agrega las aplicaciones **`accounts`** (ingreso con token) y **`orders`** (pedidos).
- **`frontend/`** — React 19 + Vite + React Router + Axios. Pantallas de catálogo, detalle, carrito, ingreso y «mis pedidos».

El flujo completo funciona: el usuario navega el catálogo, arma su carrito (que sobrevive a recargar la página), ingresa con su cuenta, confirma el pedido, el servidor calcula el total y descuenta existencias, y el pedido aparece en «mis pedidos».

**Cómo correrlo**

```bash
# Backend (terminal 1)
cd backend
python -m venv .venv && .venv\Scripts\activate     # en macOS: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_shop          # 8 productos fijos
python manage.py createsuperuser    # luego crear los 2 usuarios de prueba desde /admin/
python manage.py runserver          # http://localhost:8000

# Frontend (terminal 2)
cd frontend
npm install
npm run dev                         # http://localhost:5173
```

## 2. Estructura del proyecto

![Estructura del proyecto en VS Code](evidencias/cap15-estructura-vscode.jpg)

```text
lab14-empresariales/
├── backend/
│   ├── config/          settings.py (sin credenciales: SECRET_KEY por variable de entorno), urls.py
│   ├── shop/            Product, catálogo /api/products/ y el carrito de sesión de la semana 13
│   ├── accounts/        serializadores de usuario y credenciales, login / logout / me
│   └── orders/          Order, OrderItem, admin, servicio de creación, vistas y pruebas
├── frontend/src/
│   ├── components/      AddToCartButton, Header, ProductCard, ProtectedRoute (una carpeta por componente)
│   ├── context/         AuthContext, CartContext, cartReducer
│   ├── hooks/           useAuth, useCart
│   ├── pages/           CatalogPage, ProductDetailPage, CartPage, LoginPage, MyOrdersPage, NotFoundPage
│   ├── services/        api (Axios), authService, authStorage, productService, orderService
│   └── utils/           money (formato S/)
└── docs/                este informe y las evidencias
```

## 3. Desarrollo por pasos

> Alumno de todos los desarrollos: **Guillermo Willard**. Cada paso tiene su commit en el repositorio (ver la sección 7).

### Paso 1 — Modelos del pedido

`Order` guarda el usuario, la fecha (`created_at`), el estado (`pending`, `paid`, `shipped`, `cancelled`) y el total. `OrderItem` guarda producto, cantidad y **el precio del momento de la compra** (`unit_price`): si mañana cambia el precio del catálogo, los pedidos viejos no cambian.

```python
class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")
    quantity = models.PositiveIntegerField()
    # Price at the moment of purchase: later catalog changes must not rewrite old orders.
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
```

**Caso de prueba:** `test_unit_price_is_frozen_at_purchase_time` — se compra a S/ 39.90, se sube el precio a S/ 99.00 y el pedido sigue mostrando S/ 39.90.

### Paso 2 — Migraciones y administrador

Se migraron los modelos y se registraron en el admin. El pedido muestra sus líneas como bloque (`TabularInline`) dentro del mismo formulario.

![Pedido con sus líneas en el administrador](evidencias/cap01-admin-pedido-con-lineas.jpg)

### Paso 3 — Serializadores y vista de ingreso

- `UserSerializer`: identidad pública (id, usuario, nombres, correo). Nunca incluye la contraseña.
- `CredentialsSerializer`: valida que lleguen `username` y `password`.
- `LoginView`: autentica con `django.contrib.auth.authenticate` y responde **200** con `{user, token}` (TokenAuthentication, `rest_framework.authtoken` instalado y migrado), **400** si falta un campo o **401** si las credenciales no son válidas. El mensaje de 401 es el mismo para usuario inexistente y contraseña errada, para no revelar qué usuarios existen.

```python
user = authenticate(request, **credentials.validated_data)
if user is None:
    return Response({"detail": "Usuario o contraseña incorrectos."}, status=401)
token, _ = Token.objects.get_or_create(user=user)
return Response({"user": UserSerializer(user).data, "token": token.key})
```

### Paso 4 — Ruta de ingreso, usuarios de prueba y pruebas desde un cliente REST

Rutas: `POST /api/auth/login/`, `POST /api/auth/logout/` (borra el token) y `GET /api/auth/me/`. Los dos usuarios de prueba (`ana.torres` y `luis.ramos`) se crearon desde el administrador; sus contraseñas son locales y no se publican en este informe.

![Creación de un usuario desde el admin](evidencias/cap02-admin-crear-usuario.jpg)

![Usuarios de prueba](evidencias/cap03-admin-usuarios.jpg)

Prueba desde el cliente REST (API navegable de DRF y `curl`):

![Ingreso correcto: 200 con identidad y token](evidencias/cap04-login-200.jpg)

![Ingreso fallido: 401](evidencias/cap05-login-401.jpg)

| Caso | Petición | Respuesta |
|---|---|---|
| Credenciales correctas (ana.torres) | usuario + contraseña | **200** `{user: {...}, token: "a820…"}` |
| Contraseña incorrecta | `ana.torres` / clave errada | **401** «Usuario o contraseña incorrectos.» |
| Usuario que no existe | `pepe` / `x` | **401** mismo mensaje |
| Falta la contraseña | solo `username` | **400** `{"password": ["Este campo es requerido."]}` |
| Segundo usuario (luis.ramos) | usuario + contraseña | **200** con otro token |

La salida completa está en `docs/evidencias/04-login-cliente-rest.txt`.

### Paso 5 — Servicio de ingreso y pantalla de ingreso en React

`services/api.js` crea la instancia de Axios con la dirección base en un solo lugar; `services/authService.js` llama a `/auth/login/`. `LoginPage` es un **formulario controlado** (el estado de React es la fuente de verdad de cada campo) que muestra el error que devuelve la API y limpia la contraseña tras un fallo.

![Pantalla de ingreso con el mensaje de error](evidencias/cap08-ingreso-error.jpg)

### Paso 6 — Identidad en el estado, en el navegador y en las peticiones

- `AuthContext` guarda `{user, token}` en el estado de React y lo copia en `localStorage` (`shop.auth`). Se lee **una sola vez** al iniciar la app: no se le pregunta al servidor quién es el usuario en cada pantalla.
- Un interceptor de Axios añade `Authorization: Token <token>` a cada petición. Si una petición con token recibe 401 (token borrado), se cierra la sesión local.
- La cabecera muestra el nombre del usuario y el botón **Salir** (que llama a `/auth/logout/` para invalidar el token en el servidor).

```js
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});
```

![Cabecera con el usuario identificado](evidencias/cap09-carrito-con-sesion.jpg)

### Paso 7 — Enrutado y protección en los dos lados

| Ruta React | Pantalla | ¿Exige identidad? |
|---|---|---|
| `/` | Catálogo | No |
| `/productos/:sku` | Detalle | No |
| `/carrito` | Carrito | No (confirmar sí) |
| `/ingresar` | Ingreso | No |
| `/mis-pedidos` | Mis pedidos | **Sí** (`ProtectedRoute`) |

`ProtectedRoute` redirige a `/ingresar` y recuerda de dónde venía el usuario. Pero eso solo es comodidad: la protección real está en Django, donde las vistas de pedidos llevan `permission_classes = [IsAuthenticated]`. Sin token, la API responde **401** aunque se llame sin pasar por React.

![Sin sesión, /mis-pedidos redirige a ingresar](evidencias/cap14-ruta-protegida-redirige.jpg)

### Paso 8 — El carrito como estado compartido

El carrito es un `useReducer` dentro de `CartProvider` con las acciones `add`, `setQuantity`, `remove`, `clear` (y `syncStock`, usada en el paso 11). El contador de la cabecera (`count`) sale del mismo estado. Cada cambio se copia a `localStorage` (`shop.cart`); además, si el carrito cambia en otra pestaña, se toma esa versión (evento `storage`).

![Catálogo después de recargar: el contador sigue en 4](evidencias/cap06-catalogo-tras-recargar.jpg)

**Caso de prueba:** se agregaron 4 artículos, se recargó la página y el contador y las líneas siguieron igual.

### Paso 9 — Pantalla del carrito

Detalle de cada línea (producto, precio, cantidad con − / +, subtotal y Quitar) y un **total estimado** con un aviso: es *provisional* porque se calcula con los precios que se vieron en el catálogo; el total real lo calcula el servidor al crear el pedido.

![Carrito sin sesión](evidencias/cap07-carrito-sin-sesion.jpg)

### Paso 10 — Creación del pedido y «mis pedidos»

El cliente envía **solo** `sku` y `quantity` (`POST /api/orders/`). El servidor, en una transacción:

1. valida las líneas (producto existente, cantidad ≥ 1; un mismo producto repetido se junta),
2. toma el precio de la base de datos (si el cliente manda un precio, se ignora),
3. descuenta las existencias con una actualización condicional (`stock >= cantidad`),
4. crea el pedido en estado **Pendiente** con el total calculado y lo devuelve con **201**.

`GET /api/orders/` filtra por `request.user`: cada usuario ve solo sus pedidos (y el pedido de otro por id responde 404).

```python
taken = Product.objects.filter(pk=product.pk, stock__gte=quantity).update(stock=F("stock") - quantity)
if taken == 0:
    product.refresh_from_db(fields=["stock"])
    raise OutOfStock(product, quantity, product.stock)  # rolls back the whole order
```

![Mis pedidos: el pedido #1 con el total confirmado por el servidor](evidencias/cap10-mis-pedidos.jpg)

![Las existencias ya bajaron en el catálogo](evidencias/cap13-catalogo-stock-descontado.jpg)

### Paso 11 — El caso de la última unidad

Se dejó **1 unidad** de *Mousepad* (PAD-01). Ana lo agregó a su carrito (el botón ya no deja agregar más). Luego Luis hizo **dos pedidos seguidos** del mismo producto desde el cliente REST, y al final Ana confirmó su carrito.

![Ana tiene la última unidad en su carrito](evidencias/cap11-ultima-unidad-en-carrito.jpg)

| Pedido | Respuesta de la API | Existencias después |
|---|---|---|
| 1.º de luis.ramos (1 × PAD-01) | **201 Created**, pedido #2, total S/ 8.45 | 0 |
| 2.º de luis.ramos (1 × PAD-01) | **409 Conflict** «No hay existencias suficientes de «Mousepad»: pediste 1 y quedan 0.» | 0 (no cambia) |
| Ana confirma su carrito | **409 Conflict** con el mismo mensaje | 0 |
| Misma petición sin token | **401 Unauthorized** | — |

**Qué mostró la interfaz:** el mensaje del servidor en rojo, la línea marcada como **Agotado**, el botón *Confirmar pedido* deshabilitado y la indicación «Ajusta las líneas marcadas para poder confirmar». El carrito **no** se vacía: el usuario decide si quita la línea. En el catálogo el producto aparece agotado.

![La interfaz ante el 409](evidencias/cap12-ultima-unidad-409-interfaz.jpg)

Este caso también quedó como prueba automática (`test_last_unit_second_order_is_409_and_nothing_changes`): además comprueba que si el segundo pedido trae otro producto con stock, **tampoco** se descuenta (se revierte el pedido entero). Salida en `docs/evidencias/11-ultima-unidad-api.txt`.

## 4. Tabla servidor / cliente

| Pieza | Servidor (Django) | Cliente (React) |
|---|---|---|
| Base de datos | `Product`, `Order`, `OrderItem`, `User`, `Token` | — |
| Catálogo | `GET /api/products/`, `GET /api/products/<sku>/` (públicos) | `productService`, `CatalogPage`, `ProductDetailPage`, `ProductCard` |
| Ingreso | `LoginView` + `CredentialsSerializer` + `UserSerializer` → token | `authService.login`, `LoginPage` (formulario controlado) |
| Identidad | `TokenAuthentication`, `/api/auth/me/`, `/api/auth/logout/` | `AuthContext` + `useAuth`, `authStorage` (localStorage), interceptor de Axios, `Header` |
| Protección | `IsAuthenticated` en las vistas de pedidos (401 sin token) | `ProtectedRoute` (redirige a `/ingresar`) |
| Carrito | — (el de sesión de la semana 13 sigue existiendo, pero la tienda no lo usa) | `CartContext` + `cartReducer` + `useCart`, persistido en `localStorage` |
| Total | Total **definitivo**: precios de la BD al crear el pedido | Total **provisional** en `CartPage` |
| Existencias | Se descuentan en `create_order` (transacción + update condicional); 409 si no alcanza | Límite por stock en los botones; `syncStock` al recibir 409 |
| Pedidos | `POST /api/orders/` (201/400/409), `GET /api/orders/` (solo los míos) | `orderService`, botón Confirmar en `CartPage`, `MyOrdersPage` |
| Administración | Admin con `Order` + líneas inline y `Product` con stock editable | — |

## 5. Observaciones

### Dónde vive el carrito y por qué ahí

El carrito vive **en el cliente**: en un `CartContext` colocado por encima de todas las rutas (en `main.jsx`), con copia en `localStorage`.

- **Por encima de las rutas** porque lo usan varias pantallas a la vez (cabecera, catálogo, detalle, carrito). Si cada pantalla tuviera su propio `useState`, cada una tendría una copia distinta.
- **En `localStorage`** porque así sobrevive a recargar la página y a cerrar la pestaña, y funciona **sin haber ingresado** (se puede comprar como invitado hasta el momento de confirmar).
- **No en el servidor** porque en esta etapa el carrito todavía no compromete nada: no reserva existencias ni fija precios. Por eso el cliente solo guarda *qué* quiere comprar; el precio y el total que guarda son solo para mostrar, y el servidor los vuelve a calcular al crear el pedido. La contra es que el carrito no se comparte entre dispositivos; para eso habría que guardarlo en la BD asociado al usuario (como el carrito de sesión de la semana 13).

### Cuándo se descuenta el stock

Se descuenta **al crear el pedido** (paso 10), no al pagarlo.

- **A favor:** el pedido creado ya tiene su mercadería apartada; no puede pasar que el cliente pague y luego no haya producto. Es lo más simple mientras no hay pasarela de pago.
- **En contra:** un pedido que nunca se paga deja el stock retenido. Cuando llegue el pago (semana 16) haría falta **liberar** las existencias de los pedidos `pending` que vencen (por ejemplo, a los 30 minutos) o al cancelarlos.
- **Descontar al pagar** tiene el problema opuesto: dos personas pueden crear el pedido del último producto, pagar las dos, y a una hay que devolverle el dinero.

### Qué haría falta si los dos pedidos llegaran a la vez

En el paso 11 los pedidos fueron **seguidos**. Si llegaran **al mismo tiempo**, el riesgo es que los dos lean «queda 1» antes de que alguno descuente (condición de carrera) y se venda la misma unidad dos veces. Lo implementado ya lo cubre en dos niveles:

1. **Actualización condicional en la BD:** `UPDATE ... SET stock = stock - 1 WHERE id = X AND stock >= 1`. La base de datos ejecuta esa comparación y la resta como una sola operación; solo un pedido consigue la fila, el otro recibe 0 filas afectadas → 409.
2. **Transacción atómica** (`transaction.atomic`) con `select_for_update()` y orden fijo por sku: si una línea falla se revierte todo el pedido, y en PostgreSQL las filas quedan bloqueadas hasta el final de la transacción (en un orden fijo para evitar bloqueos mutuos).

Para producción faltaría: usar **PostgreSQL** (SQLite bloquea la base entera y no soporta `select_for_update`), una **restricción `CHECK (stock >= 0)`** como última defensa (ya la da `PositiveIntegerField`), **clave de idempotencia** en `POST /api/orders/` para que un doble clic o un reintento no cree dos pedidos, y una prueba con hilos o con dos clientes reales lanzados a la vez.

## 6. Casos de prueba automáticos

`python manage.py test` → **80 pruebas, todas en verde** (67 de la semana 13 + 4 de ingreso + 9 de pedidos).

| Prueba | Qué comprueba |
|---|---|
| `test_success_returns_identity_and_token` | 200 con usuario (sin contraseña) y token |
| `test_wrong_password_is_401` | 401 y sin token |
| `test_missing_fields_is_400` | 400 si falta la contraseña |
| `test_me_and_logout_use_the_token` | `/me` responde con el token; tras `/logout` el token ya no sirve |
| `test_orders_without_token_is_401` | GET y POST de pedidos sin token → 401 |
| `test_catalog_is_public` | el catálogo no exige identidad |
| `test_create_computes_total_and_takes_stock` | 201, estado pendiente, total del servidor, stock descontado |
| `test_price_sent_by_client_is_ignored` | un precio falso en la petición no se usa |
| `test_unit_price_is_frozen_at_purchase_time` | el precio de la línea no cambia si cambia el catálogo |
| `test_invalid_bodies_are_400` | lista vacía, sku inexistente, cantidad 0, cuerpo vacío |
| `test_last_unit_second_order_is_409_and_nothing_changes` | última unidad: 201 y luego 409, sin tocar nada más |
| `test_list_only_returns_own_orders` | cada usuario ve solo sus pedidos |
| `test_someone_elses_order_is_404` | el pedido de otro usuario responde 404 |

## 7. Commits

| Commit | Paso |
|---|---|
| `2ffd56a` | Punto de partida: proyecto de la semana 13 en `backend/` |
| `64a3304` | Paso 1 — modelos `Order` y `OrderItem`; settings con admin, auth, DRF y CORS |
| `bbb8f50` | Paso 2 — migraciones y admin con líneas inline |
| `c7377b5` | Paso 3 — serializadores y vista de ingreso con token |
| `3212325` | Paso 4 — rutas de autenticación, usuarios de prueba y pruebas del ingreso |
| `e1e1c37` | Paso 5 — proyecto React, servicio y pantalla de ingreso |
| `e848e7b` | Paso 6 — `AuthContext`, cabecera `Authorization`, nombre y Salir |
| `f208c96` | Paso 7 — rutas, `ProtectedRoute` e `IsAuthenticated` |
| `304570b` | Paso 8 — carrito compartido con persistencia |
| `0658e73` | Paso 9 — pantalla del carrito con total provisional |
| `55f1bc6` | Paso 10 — creación del pedido y «mis pedidos» |
| `cd9f050` | Paso 11 — caso de la última unidad |
| (este) | Paso 12 — informe con la tabla servidor/cliente y las observaciones |

## 8. Conclusiones

1. El servidor es la única fuente de verdad del dinero y de las existencias: el cliente solo dice qué quiere comprar. Por eso el total del carrito se presenta como provisional y el precio que mande el cliente se ignora.
2. Proteger una pantalla en React no protege los datos: la seguridad real está en `IsAuthenticated` de la API, que responde 401 a cualquiera que llame sin token.
3. Poner el carrito en un contexto por encima de las rutas y copiarlo en `localStorage` hace que sea el mismo en todas las pantallas y que sobreviva a recargar la página.
4. El descuento de stock debe ser atómico: una actualización condicional dentro de una transacción evita vender dos veces la última unidad, tanto con pedidos seguidos como simultáneos.
5. Guardar el precio en cada línea del pedido mantiene correcto el historial aunque el catálogo cambie después.
