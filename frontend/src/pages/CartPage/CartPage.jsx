import { Link } from 'react-router-dom';
import useCart from '../../hooks/useCart';
import { formatMoney } from '../../utils/money';
import './CartPage.css';

export default function CartPage() {
  const { lines, count, estimatedTotal, setQuantity, removeItem, clearCart } = useCart();

  if (lines.length === 0) {
    return (
      <section>
        <div className="page-head"><h1>Carrito</h1></div>
        <div className="cart-empty">
          <p>Tu carrito está vacío.</p>
          <Link to="/" className="btn btn--primary">Ver el catálogo</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="cart">
      <div className="page-head">
        <h1>Carrito</h1>
        <p>{count} {count === 1 ? 'artículo' : 'artículos'}</p>
      </div>

      <div className="cart__layout">
        <table className="cart__table">
          <thead>
            <tr><th>Producto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th aria-label="Quitar" /></tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.sku}>
                <td>
                  <Link to={`/productos/${line.sku}`} className="cart__name">{line.name}</Link>
                  <span className="cart__sku">{line.sku}</span>
                </td>
                <td>{formatMoney(line.price)}</td>
                <td>
                  <div className="qty">
                    <button type="button" onClick={() => setQuantity(line.sku, line.quantity - 1)} aria-label="Quitar uno">−</button>
                    <input
                      type="number" min="0" max={line.stock} value={line.quantity}
                      onChange={(e) => setQuantity(line.sku, e.target.value)}
                      aria-label={`Cantidad de ${line.name}`}
                    />
                    <button type="button" onClick={() => setQuantity(line.sku, line.quantity + 1)} disabled={line.quantity >= line.stock} aria-label="Agregar uno">+</button>
                  </div>
                </td>
                <td>{formatMoney(Number(line.price) * line.quantity)}</td>
                <td><button type="button" className="btn btn--ghost btn--danger" onClick={() => removeItem(line.sku)}>Quitar</button></td>
              </tr>
            ))}
          </tbody>
        </table>

        <aside className="cart__summary">
          <div className="cart__total">
            <span>Total estimado</span>
            <strong>{formatMoney(estimatedTotal)}</strong>
          </div>
          <p className="alert alert--warn cart__note">
            Total <strong>provisional</strong>: se calcula con los precios que viste en el catálogo.
            El total real lo calcula y confirma el servidor al crear el pedido, con los precios y
            existencias de ese momento.
          </p>
          <button type="button" className="btn btn--ghost" onClick={clearCart}>Vaciar carrito</button>
        </aside>
      </div>
    </section>
  );
}
