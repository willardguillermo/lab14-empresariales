import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { describeError } from '../../services/api';
import { getProduct } from '../../services/productService';
import { formatMoney } from '../../utils/money';
import './ProductDetailPage.css';

export default function ProductDetailPage() {
  const { sku } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setProduct(null);
    setError('');
    getProduct(sku)
      .then((data) => active && setProduct(data))
      .catch((err) => active && setError(err.response?.status === 404 ? 'Ese producto no existe.' : describeError(err)));
    return () => { active = false; };
  }, [sku]);

  if (error) return <p className="alert alert--error">{error} <Link to="/">Volver al catálogo</Link></p>;
  if (!product) return <p className="muted">Cargando…</p>;

  return (
    <section className="detail">
      <Link to="/" className="detail__back">← Catálogo</Link>
      <div className="detail__grid">
        <div className="detail__thumb"><span>{product.sku.slice(0, 3)}</span></div>
        <div className="detail__info">
          <span className="detail__sku">{product.sku}</span>
          <h1>{product.name}</h1>
          <p className="detail__price">{formatMoney(product.price)}</p>
          <p className={product.stock ? 'muted' : 'detail__out'}>
            {product.stock ? `${product.stock} unidades disponibles` : 'Agotado'}
          </p>
        </div>
      </div>
    </section>
  );
}
