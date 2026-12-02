import { createContext, useCallback, useEffect, useMemo, useReducer } from 'react';
import { cartReducer, initialCart } from './cartReducer';

export const CartContext = createContext(null);

const STORAGE_KEY = 'shop.cart';

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : initialCart;
  } catch {
    return initialCart;
  }
}

/**
 * The cart lives HERE: one provider above every route, so the catalog, the detail, the header and
 * the cart screen read and change the same lines. Each change is copied to localStorage, so a
 * reload (or another tab) sees the same cart.
 */
export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(cartReducer, initialCart, loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  // Another tab changed the cart: take its version.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) dispatch({ type: 'replace', lines: loadCart() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = useCallback((product, quantity = 1) => dispatch({ type: 'add', product, quantity }), []);
  const setQuantity = useCallback((sku, quantity) => dispatch({ type: 'setQuantity', sku, quantity }), []);
  const removeItem = useCallback((sku) => dispatch({ type: 'remove', sku }), []);
  const clearCart = useCallback(() => dispatch({ type: 'clear' }), []);
  const syncStock = useCallback((sku, available) => dispatch({ type: 'syncStock', sku, available }), []);

  const value = useMemo(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    // Provisional: computed with the prices the catalog showed. The server has the last word.
    const estimatedTotal = lines.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0);
    const quantityOf = (sku) => lines.find((line) => line.sku === sku)?.quantity ?? 0;
    const hasStockProblems = lines.some((line) => line.quantity > line.stock);
    return { lines, count, estimatedTotal, hasStockProblems, quantityOf, addItem, setQuantity, removeItem, clearCart, syncStock };
  }, [lines, addItem, setQuantity, removeItem, clearCart, syncStock]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
