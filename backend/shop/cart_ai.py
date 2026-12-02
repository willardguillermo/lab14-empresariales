"""Shopping cart written by an AI assistant (version under review)."""
from decimal import Decimal

from shop.domain import (
    COUPONS,
    CartError,
    InvalidCoupon,
    InvalidQuantity,
    Line,
    OutOfStock,
    UnknownProduct,
    money,
)

IGV = Decimal("0.18")


def _money(value):
    # FIX 1: Decimal + ROUND_HALF_UP (the old round(float, 2) gave 0.84 for 0.845)
    return money(Decimal(value))


def _check_qty(qty):
    if isinstance(qty, bool) or not isinstance(qty, int) or qty < 1:
        raise InvalidQuantity(f"Cantidad no válida: {qty!r}")


class Cart:
    def __init__(self, catalog):
        self._catalog = catalog
        self._qty = {}
        self._prices = {}
        self._coupons = []

    def to_state(self):
        return {"qty": dict(self._qty), "prices": {k: str(v) for k, v in self._prices.items()},
                "coupons": list(self._coupons)}

    @classmethod
    def from_state(cls, catalog, state):
        cart = cls(catalog)
        cart._qty = {sku: int(q) for sku, q in state.get("qty", {}).items() if sku in catalog}
        cart._prices = {k: Decimal(v) for k, v in state.get("prices", {}).items() if k in cart._qty}
        cart._coupons = list(state.get("coupons", []))[-1:]  # FIX 5: at most one coupon
        return cart

    def add(self, sku, qty=1):
        _check_qty(qty)
        product = self._catalog.get(sku)
        if product is None:
            raise UnknownProduct(f"No existe el producto {sku!r}")
        wanted = self._qty.get(sku, 0) + qty  # FIX 3: count what is already in the cart
        if wanted > product.stock:
            raise OutOfStock(f"{sku}: tendrías {wanted} y quedan {product.stock}")
        self._qty[sku] = wanted
        self._prices[sku] = product.price  # FIX 2: the catalog is the only source of the price

    def remove(self, sku, qty=None):
        if sku not in self._qty:
            raise UnknownProduct(f"{sku!r} no está en el carrito")
        if qty is None:
            del self._qty[sku]
            del self._prices[sku]
            return
        _check_qty(qty)
        self._qty[sku] -= qty
        if self._qty[sku] <= 0:  # FIX 4: removing more than there is drops the line, never negative
            del self._qty[sku]
            del self._prices[sku]

    def qty_of(self, sku):
        return self._qty.get(sku, 0)

    def lines(self):
        return [
            Line(sku, self._catalog[sku].name, self._catalog[sku].price, qty)  # FIX 2: price from the catalog
            for sku, qty in self._qty.items()
        ]

    def apply_coupon(self, code):
        code = (code or "").strip().upper()
        if code not in COUPONS:
            raise InvalidCoupon(f"Cupón desconocido: {code!r}")
        self._coupons = [code]  # FIX 5: one coupon per cart; applying again replaces, never accumulates

    def _subtotal(self):
        return sum((l.unit_price * l.qty for l in self.lines()), Decimal("0"))

    def _discount(self):
        subtotal = self._subtotal()
        total_discount = Decimal("0")
        for code in self._coupons:
            kind, amount = COUPONS[code]
            if kind == "percent":
                total_discount += _money(subtotal * amount / 100)
            else:
                total_discount += min(amount, subtotal)
        return total_discount

    def subtotal(self):
        return _money(self._subtotal())

    def discount(self):
        return _money(self._discount())

    def igv(self):
        return _money((self.subtotal() - self.discount()) * IGV)

    def total(self):
        return _money(self.subtotal() - self.discount()) + self.igv()

    def summary(self):
        return {
            "lines": [
                {"sku": l.sku, "name": l.name, "unit_price": f"{l.unit_price:.2f}", "qty": l.qty,
                 "line_total": f"{l.total:.2f}"}
                for l in self.lines()
            ],
            "coupon": self._coupons[-1] if self._coupons else None,
            "subtotal": f"{self.subtotal():.2f}",
            "discount": f"{self.discount():.2f}",
            "igv": f"{self.igv():.2f}",
            "total": f"{self.total():.2f}",
        }

    def checkout(self):
        if not self._qty:
            raise CartError("El carrito está vacío")
        # FIX 3: check the stock AGAIN for every line before lowering any of it
        for sku, qty in self._qty.items():
            if qty > self._catalog[sku].stock:
                raise OutOfStock(f"{sku}: pides {qty} y quedan {self._catalog[sku].stock}")
        order = self.summary()
        for sku, qty in self._qty.items():
            self._catalog[sku].stock -= qty
        self._qty = {}
        self._prices = {}
        self._coupons = []
        return order


def add_from_payload(cart, payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("sku"), str):
        raise CartError("Falta el campo «sku»")
    cart.add(payload["sku"], payload.get("qty", 1))  # FIX 2: never read «price» from the request
