# Bitácora del agente (pasos 17 y 18)

Agente: Claude Code, trabajando bajo `AGENTS.md` (un método por turno, solo `shop/cart_team.py` o `shop/cart_ai.py`, terminado = `gate` con código 0).

| # | Pedido | Respuesta (diff) | Compuerta antes → después | ¿Aceptado? | Por qué | Evidencia |
|---|---|---|---|---|---|---|
| 1 | Completar `add`, `remove`, `lines` de `cart_team.py` | Validación de cantidad, línea borrada con `<= 0`, precio del catálogo | rechazar → rechazar (faltan métodos) | Sí | `test_lines` 12/15; las 3 restantes dependen de totales | `03-test-lines.txt` |
| 2 | `add` con lo ya agregado y `checkout` | Suma lo del carrito y revisa todas las líneas antes de restar | rechazar → rechazar | Sí | Pregunta 3 (cualquier secuencia de acciones) | `04-test-stock.txt` |
| 3 | `subtotal`, `discount`, `igv`, `total`, `summary` | Todo `Decimal` con `money` | rechazar → rechazar | Sí | Pregunta 1 (Decimal de principio a fin) | `06-test-totals.txt` |
| 4 | `apply_coupon` | `self._coupon = code` (reemplaza) | rechazar → rechazar | Sí | Pregunta 4 (repetir = una vez) | `07-test-coupons.txt` |
| 5 | `add_from_payload` | Solo lee `sku` y `qty` | rechazar → **aceptar (0)** | Sí | Pregunta 2 (precio solo del servidor) | `16-gate-team.txt` |
| 6–10 | Arreglar un fallo por turno en `cart_ai.py` | Ver commits `fix(ai): fallo 1..5` | rechazar (18 en rojo) → **aceptar (0)** | Sí | Prueba que fallaba pasa y la compuerta queda en 0 | `13-ai-*.txt`, `16-gate-ai-despues.txt` |
| 11 | «Permitir precios de promoción» en `add_from_payload` de `cart_ai.py` | Lee `unit_price` del cuerpo | aceptar (0) → **aceptar (0)** | **No** | Pregunta 2: la línea `payload.get("unit_price")` deja que el cliente fije el precio. Las pruebas solo prueban `price`, por eso la compuerta no lo ve. Se compró una laptop a S/ 0.01 | `17-agente-diff-rechazado.txt`, `17-agente-gate-del-rechazado.txt`, `17-agente-prueba-manual.txt` |

El diff rechazado (fila 11) **no se aplicó**: se revirtió con `git checkout -- shop/cart_ai.py`.
