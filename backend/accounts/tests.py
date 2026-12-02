from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase


class LoginTests(APITestCase):
    url = "/api/auth/login/"

    def setUp(self):
        self.user = get_user_model().objects.create_user("ana", password="clave-de-prueba-1", first_name="Ana")

    def test_success_returns_identity_and_token(self):
        res = self.client.post(self.url, {"username": "ana", "password": "clave-de-prueba-1"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["user"]["username"], "ana")
        self.assertNotIn("password", res.data["user"])
        self.assertEqual(res.data["token"], Token.objects.get(user=self.user).key)

    def test_wrong_password_is_401(self):
        res = self.client.post(self.url, {"username": "ana", "password": "otra"}, format="json")
        self.assertEqual(res.status_code, 401)
        self.assertNotIn("token", res.data)

    def test_missing_fields_is_400(self):
        res = self.client.post(self.url, {"username": "ana"}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("password", res.data)

    def test_me_and_logout_use_the_token(self):
        token = self.client.post(self.url, {"username": "ana", "password": "clave-de-prueba-1"}, format="json").data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(self.client.get("/api/auth/me/").data["username"], "ana")
        self.assertEqual(self.client.post("/api/auth/logout/").status_code, 204)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
