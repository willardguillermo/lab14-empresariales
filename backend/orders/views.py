from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from orders.models import Order
from orders.serializers import OrderCreateSerializer, OrderSerializer
from orders.services import OutOfStock, create_order


class OrderListCreateView(generics.ListCreateAPIView):
    """GET: only the orders of the identified user. POST: create an order from {items: [{sku, quantity}]}.

    IsAuthenticated: hiding the screen in React does not stop anyone from calling the API, so the
    server checks the token by itself.
    """

    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        return OrderCreateSerializer if self.request.method == "POST" else OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")

    def create(self, request, *args, **kwargs):
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order = create_order(request.user, serializer.validated_data["items"])
        except OutOfStock as exc:
            return Response(
                {"detail": str(exc), "sku": exc.product.sku, "requested": exc.requested, "available": exc.available},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(generics.RetrieveAPIView):
    """One order, only if it belongs to the user (someone else's id answers 404, not 403)."""

    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")
