# Lab 14 — Componentes de una aplicación de comercio electrónico

Desarrollo de Aplicaciones Empresariales (Tecsup, 2026-2) · Guillermo Willard · Sección A

Tienda en línea con ingreso por token, carrito compartido y persistente, y creación de pedidos que descuenta existencias.

| Carpeta | Proyecto |
|---|---|
| `backend/` | Django 6 + Django REST Framework (parte del proyecto de la semana 13) |
| `frontend/` | React 19 + Vite + React Router + Axios |
| `docs/` | Informe (`INFORME-LAB14.md` / `.docx`) y evidencias |

## Puesta en marcha

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_shop
python manage.py createsuperuser  # luego crear los usuarios de prueba en http://localhost:8000/admin/
python manage.py runserver

# Frontend (otra terminal)
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

Pruebas del backend: `python manage.py test` (80 pruebas).

## API

| Método y ruta | Identidad | Respuesta |
|---|---|---|
| `POST /api/auth/login/` | — | 200 `{user, token}` · 400 · 401 |
| `POST /api/auth/logout/` | Token | 204 (borra el token) |
| `GET /api/auth/me/` | Token | 200 usuario · 401 |
| `GET /api/products/` · `GET /api/products/<sku>/` | — | 200 · 404 |
| `POST /api/orders/` `{items: [{sku, quantity}]}` | Token | 201 pedido · 400 · 401 · 409 sin existencias |
| `GET /api/orders/` · `GET /api/orders/<id>/` | Token | solo los pedidos del usuario |

Cabecera: `Authorization: Token <token>`.
