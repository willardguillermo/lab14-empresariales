import { useEffect, useState } from 'react';
import AddToCartButton from '../../components/AddToCartButton/AddToCartButton';
import ProductCard from '../../components/ProductCard/ProductCard';
import { describeError } from '../../services/api';
import { listProducts } from '../../services/productService';
import './CatalogPage.css';

export default function CatalogPage() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listProducts()
      .then((data) => { if (active) { setProducts(data); setStatus('ready'); } })
      .catch((err) => { if (active) { setError(describeError(err)); setStatus('error'); } });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="page-head">
        <h1>Catálogo</h1>
        <p>Precios y existencias que manda el servidor.</p>
      </div>
      {status === 'loading' && <p className="muted">Cargando productos…</p>}
      {status === 'error' && <p className="alert alert--error">{error}</p>}
      {status === 'ready' && (
        <div className="catalog-grid">
          {products.map((product) => (
            <ProductCard key={product.sku} product={product} action={<AddToCartButton product={product} />} />
          ))}
        </div>
      )}
    </section>
  );
}
