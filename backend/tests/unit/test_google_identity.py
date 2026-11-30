"""Offline checks for the security-sensitive Google ID-token verifier."""

import base64
import json
import time
from unittest.mock import patch

import pytest
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa

from apps.identity.google import GoogleIdentityError, verify_google_id_token


def _segment(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode().rstrip("=")


@pytest.fixture
def signed_google_token() -> tuple[str, dict[str, dict[str, str]], rsa.RSAPrivateKey]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_numbers = private_key.public_key().public_numbers()
    key_data = {
        "kid": "test-key",
        "kty": "RSA",
        "alg": "RS256",
        "n": _segment(public_numbers.n.to_bytes((public_numbers.n.bit_length() + 7) // 8, "big")),
        "e": _segment(public_numbers.e.to_bytes((public_numbers.e.bit_length() + 7) // 8, "big")),
    }
    header = _segment(json.dumps({"alg": "RS256", "kid": "test-key"}).encode())
    claims = _segment(
        json.dumps(
            {
                "iss": "https://accounts.google.com",
                "aud": "client-id",
                "sub": "google-user-123",
                "exp": time.time() + 300,
                "iat": time.time(),
            }
        ).encode()
    )
    signing_input = f"{header}.{claims}".encode("ascii")
    signature = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    return f"{header}.{claims}.{_segment(signature)}", {"test-key": key_data}, private_key


def test_accepts_signed_token_for_configured_audience(signed_google_token) -> None:
    token, keys, _private_key = signed_google_token
    with patch("apps.identity.google._load_google_jwks", return_value=keys):
        claims = verify_google_id_token(token, "client-id")
    assert claims["sub"] == "google-user-123"


def test_rejects_token_for_another_audience(signed_google_token) -> None:
    token, keys, _private_key = signed_google_token
    with (
        patch("apps.identity.google._load_google_jwks", return_value=keys),
        pytest.raises(GoogleIdentityError, match="not for this application"),
    ):
        verify_google_id_token(token, "different-client")


def test_rejects_expired_signed_token(signed_google_token) -> None:
    token, keys, private_key = signed_google_token
    header, _claims, _signature = token.split(".")
    expired_claims = _segment(
        json.dumps(
            {
                "iss": "https://accounts.google.com",
                "aud": "client-id",
                "sub": "google-user-123",
                "exp": time.time() - 1,
                "iat": time.time() - 300,
            }
        ).encode()
    )
    signing_input = f"{header}.{expired_claims}".encode("ascii")
    expired_signature = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    with (
        patch("apps.identity.google._load_google_jwks", return_value=keys),
        pytest.raises(GoogleIdentityError, match="expired"),
    ):
        verify_google_id_token(
            f"{header}.{expired_claims}.{_segment(expired_signature)}", "client-id"
        )


def test_rejects_malformed_token() -> None:
    with pytest.raises(GoogleIdentityError, match="Malformed"):
        verify_google_id_token("not-an-id-token", "client-id")
