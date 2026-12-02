// Pure reducer: (lines, action) -> new lines. Easy to reason about and to test without React.
// A line keeps the price and stock the catalog showed when it was added: they are only for
// display. The server recalculates everything when the order is created.

export const initialCart = [];

export function cartReducer(lines, action) {
  switch (action.type) {
    case 'add': {
      const { product, quantity = 1 } = action;
      const existing = lines.find((line) => line.sku === product.sku);
      if (existing) {
        return lines.map((line) =>
          line.sku === product.sku
            ? { ...line, quantity: Math.min(line.quantity + quantity, product.stock), price: product.price, stock: product.stock }
            : line,
        );
      }
      if (product.stock < 1) return lines;
      return [
        ...lines,
        { sku: product.sku, name: product.name, price: product.price, stock: product.stock, quantity: Math.min(quantity, product.stock) },
      ];
    }
    case 'setQuantity': {
      const quantity = Math.floor(Number(action.quantity));
      if (!Number.isFinite(quantity)) return lines;
      if (quantity <= 0) return lines.filter((line) => line.sku !== action.sku);
      return lines.map((line) => (line.sku === action.sku ? { ...line, quantity: Math.min(quantity, line.stock) } : line));
    }
    case 'remove':
      return lines.filter((line) => line.sku !== action.sku);
    case 'syncStock':
      // The server said how many units are really left: keep the line, show the conflict.
      return lines.map((line) => (line.sku === action.sku ? { ...line, stock: action.available } : line));
    case 'clear':
      return initialCart;
    case 'replace':
      return Array.isArray(action.lines) ? action.lines : lines;
    default:
      throw new Error(`Unknown cart action: ${action.type}`);
  }
}
