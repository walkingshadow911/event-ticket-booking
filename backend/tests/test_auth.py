"""Behaviour of POST /api/auth/register and POST /api/auth/login."""
from app.security import decode_access_token


REGISTER_URL = "/api/auth/register"


def register(client, email="asha@example.com", password="secret123", name="Asha Rao", **extra):
    return client.post(
        REGISTER_URL, json={"name": name, "email": email, "password": password, **extra}
    )


class TestRegister:
    def test_creates_user_and_returns_access_token(self, client):
        response = register(client)

        assert response.status_code == 201
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["email"] == "asha@example.com"
        assert body["user"]["name"] == "Asha Rao"
        assert body["user"]["role"] == "user"
        assert "password" not in body["user"]
        assert "password_hash" not in body["user"]

    def test_rejects_duplicate_email_case_insensitively(self, client):
        register(client, email="asha@example.com")

        response = register(client, email="ASHA@example.com")

        assert response.status_code == 409
        assert "already registered" in response.json()["detail"]

    def test_rejects_invalid_email(self, client):
        assert register(client, email="not-an-email").status_code == 422

    def test_rejects_password_shorter_than_eight_characters(self, client):
        assert register(client, password="short").status_code == 422

    def test_cannot_self_assign_admin_role(self, client):
        response = register(client, role="admin")

        assert response.status_code == 201
        assert response.json()["user"]["role"] == "user"


LOGIN_URL = "/api/auth/login"


class TestLogin:
    def test_returns_jwt_carrying_user_id_and_role(self, client):
        user_id = register(client).json()["user"]["id"]

        response = client.post(LOGIN_URL, json={"email": "asha@example.com", "password": "secret123"})

        assert response.status_code == 200
        body = response.json()
        assert body["user"]["email"] == "asha@example.com"
        claims = decode_access_token(body["access_token"])
        assert claims["sub"] == str(user_id)
        assert claims["role"] == "user"

    def test_email_is_matched_case_insensitively(self, client):
        register(client)

        response = client.post(LOGIN_URL, json={"email": "Asha@Example.com", "password": "secret123"})

        assert response.status_code == 200

    def test_rejects_wrong_password(self, client):
        register(client)

        response = client.post(LOGIN_URL, json={"email": "asha@example.com", "password": "wrong-pass"})

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    def test_rejects_unknown_email_with_the_same_message(self, client):
        response = client.post(LOGIN_URL, json={"email": "ghost@example.com", "password": "secret123"})

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"
