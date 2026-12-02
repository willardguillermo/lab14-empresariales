import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { describeError } from '../../services/api';
import { listMyOrders } from '../../services/orderService';
import { formatMoney } from '../../utils/money';
import './MyOrdersPage.css';

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

export default function MyOrdersPage() {
  const { state } = useLocation();
  const created = state?.created;
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listMyOrders()
      .then((data) => { if (active) { setOrders(data); setStatus('ready'); } })
      .catch((err) => { if (active) { setError(describeError(err)); setStatus('error'); } });
    return () => { active = false; };
  }, []);

  return (
    <section className="orders">
      <div className="page-head">
        <h1>Mis pedidos</h1>
        <p>Solo aparecen los pedidos de la cuenta con la que ingresaste.</p>
      </div>
      {created && (
        <p className="alert alert--ok">
          Pedido #{created.id} creado ({created.status_display}). Total confirmado por el servidor:{' '}
          <strong>{formatMoney(created.total)}</strong>
          {Number(created.total).toFixed(2) !== Number(state.estimatedTotal).toFixed(2) &&
            ` (el carrito estimaba ${formatMoney(state.estimatedTotal)})`}
        </p>
      )}
      {status === 'loading' && <p className="muted">Cargando pedidos…</p>}
      {status === 'error' && <p className="alert alert--error">{error}</p>}
      {status === 'ready' && orders.length === 0 && <p className="muted">Todavía no tienes pedidos.</p>}
      {orders.map((order) => (
        <article key={order.id} className="order">
          <header className="order__head">
            <strong>Pedido #{order.id}</strong>
            <span className="muted">{dateFormat.format(new Date(order.created_at))}</span>
            <span className={`order__status order__status--${order.status}`}>{order.status_display}</span>
            <strong className="order__total">{formatMoney(order.total)}</strong>
          </header>
          <ul className="order__items">
            {order.items.map((item) => (
              <li key={item.sku}>
                <span>{item.quantity} × {item.name}</span>
                <span className="muted">{formatMoney(item.unit_price)} c/u</span>
                <span>{formatMoney(item.subtotal)}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
