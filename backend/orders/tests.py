from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from shop.seed_data import seed


class ProtectedOrdersTests(APITestCase):
    def setUp(self):
        seed()
        self.user = get_user_model().objects.create_user("ana", password="clave-de-prueba-1")

    def test_orders_without_token_is_401(self):
        self.assertEqual(self.client.get("/api/orders/").status_code, 401)

    def test_catalog_is_public(self):
        res = self.client.get("/api/products/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 8)
        self.assertEqual(self.client.get("/api/products/MOU-01/").data["name"], "Mouse inalámbrico")
