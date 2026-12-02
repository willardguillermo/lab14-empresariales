from django.urls import path

from shop import api_views, views

urlpatterns = [
    # Catalog (week 14, React client)
    path("products/", api_views.ProductListView.as_view(), name="product-list"),
    path("products/<str:sku>/", api_views.ProductDetailView.as_view(), name="product-detail"),
    # Session cart of week 13 (kept as it was: its tests still pass)
    path("cart/", views.cart_detail),
    path("cart/items/", views.cart_add),
    path("cart/items/<str:sku>/", views.cart_remove),
    path("cart/coupon/", views.cart_coupon),
    path("cart/checkout/", views.cart_checkout),
    path("cart/audit/", views.cart_audit),
]
