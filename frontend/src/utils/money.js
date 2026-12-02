const formatter = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

/** The API sends money as strings ("39.90"); this is only for showing it. */
export function formatMoney(value) {
  return formatter.format(Number(value));
}
