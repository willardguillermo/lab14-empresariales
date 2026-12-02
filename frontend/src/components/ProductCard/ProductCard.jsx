import { Link } from 'react-router-dom';
import { formatMoney } from '../../utils/money';
import './ProductCard.css';

export default function ProductCard({ product, action }) {
  const soldOut = product.stock === 0;
  return (
    <article className="product-card">
      <Link to={`/productos/${product.sku}`} className="product-card__thumb" aria-label={product.name}>
        <span>{product.sku.slice(0, 3)}</span>
      </Link>
      <div className="product-card__body">
        <Link to={`/productos/${product.sku}`} className="product-card__name">{product.name}</Link>
        <span className="product-card__sku">{product.sku}</span>
        <div className="product-card__row">
          <strong className="product-card__price">{formatMoney(product.price)}</strong>
          <span className={soldOut ? 'product-card__stock product-card__stock--out' : 'product-card__stock'}>
            {soldOut ? 'Agotado' : `${product.stock} disponibles`}
          </span>
        </div>
        {action}
      </div>
    </article>
  );
}
