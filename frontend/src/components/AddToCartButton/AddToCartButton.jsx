import useCart from '../../hooks/useCart';

export default function AddToCartButton({ product, quantity = 1 }) {
  const { addItem, quantityOf } = useCart();
  const inCart = quantityOf(product.sku);
  const reachedStock = inCart >= product.stock;

  return (
    <button
      type="button"
      className="btn btn--primary"
      disabled={product.stock === 0 || reachedStock}
      onClick={() => addItem(product, quantity)}
    >
      {product.stock === 0 ? 'Agotado' : reachedStock ? 'Ya tienes todas las unidades' : 'Agregar al carrito'}
      {inCart > 0 && !reachedStock && <small>({inCart} en el carrito)</small>}
    </button>
  );
}
