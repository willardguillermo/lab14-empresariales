"""Read-only catalog for the React client. Public: browsing the shop needs no identity."""
from rest_framework import generics
from rest_framework.permissions import AllowAny

from shop.models import Product
from shop.serializers import ProductSerializer


class ProductListView(generics.ListAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]


class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    lookup_field = "sku"
