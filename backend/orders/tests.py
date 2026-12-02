from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from orders.models import Order
from shop.models import Product
from shop.seed_data import seed

URL = "/api/orders/"


class OrdersApiTests(APITestCase):
    def setUp(self):
        seed()
        User = get_user_model()
        self.ana = User.objects.create_user("ana", password="clave-de-prueba-1")
        self.luis = User.objects.create_user("luis", password="clave-de-prueba-2")

    def as_user(self, user):
        self.client.force_authenticate(user)

    def stock(self, sku):
        return Product.objects.get(sku=sku).stock

    # --- protection ---------------------------------------------------------------------------
    def test_orders_without_token_is_401(self):
        self.assertEqual(self.client.get(URL).status_code, 401)
        self.assertEqual(self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 1}]}, format="json").status_code, 401)

    def test_catalog_is_public(self):
        res = self.client.get("/api/products/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 8)

    # --- creation ------------------------------------------------------------------------------
    def test_create_computes_total_and_takes_stock(self):
        self.as_user(self.ana)
        res = self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 2}, {"sku": "CAB-01", "quantity": 1}]}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(Decimal(res.data["total"]), Decimal("39.90") * 2 + Decimal("12.35"))
        self.assertEqual(self.stock("MOU-01"), 18)
        self.assertEqual(self.stock("CAB-01"), 49)

    def test_price_sent_by_client_is_ignored(self):
        self.as_user(self.ana)
        res = self.client.post(URL, {"items": [{"sku": "LAP-01", "quantity": 1, "price": "0.01"}]}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["items"][0]["unit_price"], "2499.90")

    def test_unit_price_is_frozen_at_purchase_time(self):
        self.as_user(self.ana)
        self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 1}]}, format="json")
        Product.objects.filter(sku="MOU-01").update(price=Decimal("99.00"))
        self.assertEqual(self.client.get(URL).data[0]["items"][0]["unit_price"], "39.90")

    def test_invalid_bodies_are_400(self):
        self.as_user(self.ana)
        for body in ({"items": []}, {"items": [{"sku": "NOPE", "quantity": 1}]}, {"items": [{"sku": "MOU-01", "quantity": 0}]}, {}):
            with self.subTest(body=body):
                self.assertEqual(self.client.post(URL, body, format="json").status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_last_unit_second_order_is_409_and_nothing_changes(self):
        Product.objects.filter(sku="PAD-01").update(stock=1)
        self.as_user(self.ana)
        first = self.client.post(URL, {"items": [{"sku": "PAD-01", "quantity": 1}]}, format="json")
        self.as_user(self.luis)
        second = self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 1}, {"sku": "PAD-01", "quantity": 1}]}, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 409)
        self.assertEqual(second.data["available"], 0)
        self.assertEqual(self.stock("PAD-01"), 0)
        self.assertEqual(self.stock("MOU-01"), 20)  # the whole second order was rolled back
        self.assertEqual(Order.objects.count(), 1)

    # --- listing -------------------------------------------------------------------------------
    def test_list_only_returns_own_orders(self):
        self.as_user(self.ana)
        self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 1}]}, format="json")
        self.as_user(self.luis)
        own = self.client.post(URL, {"items": [{"sku": "KEY-01", "quantity": 1}]}, format="json").data["id"]
        ids = [order["id"] for order in self.client.get(URL).data]
        self.assertEqual(ids, [own])

    def test_someone_elses_order_is_404(self):
        self.as_user(self.ana)
        order_id = self.client.post(URL, {"items": [{"sku": "MOU-01", "quantity": 1}]}, format="json").data["id"]
        self.as_user(self.luis)
        self.assertEqual(self.client.get(f"{URL}{order_id}/").status_code, 404)
