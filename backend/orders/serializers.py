from rest_framework import serializers

from orders.models import Order, OrderItem
from shop.models import Product


class OrderItemSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source="product.sku", read_only=True)
    name = serializers.CharField(source="product.name", read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ("sku", "name", "quantity", "unit_price", "subtotal")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = ("id", "created_at", "status", "status_display", "total", "items")
        read_only_fields = fields


class OrderLineInputSerializer(serializers.Serializer):
    """One line as the client sends it. There is no price field: any price sent is ignored."""

    sku = serializers.CharField(max_length=20)
    quantity = serializers.IntegerField(min_value=1, max_value=999)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderLineInputSerializer(many=True, allow_empty=False)

    def validate_items(self, items):
        quantities = {}
        for item in items:  # the same sku twice becomes one line
            quantities[item["sku"]] = quantities.get(item["sku"], 0) + item["quantity"]
        known = set(Product.objects.filter(sku__in=quantities).values_list("sku", flat=True))
        unknown = sorted(set(quantities) - known)
        if unknown:
            raise serializers.ValidationError(f"Productos que no existen: {', '.join(unknown)}.")
        return quantities
