"""Order creation: the one place where stock goes down.

The client only sends WHAT it wants (sku and quantity). Prices, total and stock are decided here,
inside a transaction, so a failure in any line leaves the database exactly as it was.
"""
from decimal import Decimal

from django.db import transaction
from django.db.models import F

from orders.models import Order, OrderItem
from shop.models import Product


class OutOfStock(Exception):
    def __init__(self, product, requested, available):
        self.product = product
        self.requested = requested
        self.available = available
        super().__init__(
            f"No hay existencias suficientes de «{product.name}»: pediste {requested} "
            f"y quedan {available}."
        )


def create_order(user, quantities):
    """quantities: {sku: quantity} already validated (known skus, quantity >= 1).

    Stock is decremented with a CONDITIONAL update (stock >= quantity) evaluated by the database,
    so two requests can never take the same last unit, even if they run at the same time.
    """
    with transaction.atomic():
        order = Order.objects.create(user=user, status=Order.Status.PENDING)
        total = Decimal("0")
        # Fixed order (by sku) so concurrent orders lock rows in the same sequence.
        for sku in sorted(quantities):
            quantity = quantities[sku]
            product = Product.objects.select_for_update().get(sku=sku)
            taken = Product.objects.filter(pk=product.pk, stock__gte=quantity).update(stock=F("stock") - quantity)
            if taken == 0:
                product.refresh_from_db(fields=["stock"])
                raise OutOfStock(product, quantity, product.stock)  # rolls back the whole order
            OrderItem.objects.create(order=order, product=product, quantity=quantity, unit_price=product.price)
            total += product.price * quantity
        order.total = total
        order.save(update_fields=["total"])
    return order
