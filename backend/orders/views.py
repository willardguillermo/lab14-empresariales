from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from orders.models import Order
from orders.serializers import OrderSerializer


class OrderListView(generics.ListAPIView):
    """Orders of the identified user. IsAuthenticated: hiding the screen in React does not stop
    anyone from calling the API, so the server checks the token by itself."""

    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")
