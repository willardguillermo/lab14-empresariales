import useCart from '../../hooks/useCart';
import './AddToCartButton.css';

export default function AddToCartButton({ product, quantity = 1 }) {
  const { addItem, quantityOf } = useCart();
  const inCart = quantityOf(product.sku);
  const reachedStock = inCart >= product.stock;

  let label = 'Agregar al carrito';
  if (product.stock === 0) label = 'Agotado';
  else if (reachedStock) label = 'Sin más unidades';

  return (
    <div className="add-to-cart">
      <button
        type="button"
        className="btn btn--primary add-to-cart__btn"
        disabled={product.stock === 0 || reachedStock}
        onClick={() => addItem(product, quantity)}
      >
        {label}
      </button>
      <span className="add-to-cart__note">{inCart > 0 ? `${inCart} en tu carrito` : ' '}</span>
    </div>
  );
}
