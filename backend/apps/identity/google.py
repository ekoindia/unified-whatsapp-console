"""Minimal Google OIDC ID-token verifier using Google's published JWK set.

Only RS256 tokens for this app's configured OAuth audience are accepted. The
public keys are cached according to Google's Cache-Control max-age and are
refreshed once when a token references a newly rotated key.
"""

import base64
import binascii
import json
import re
import threading
import time
from typing import Any

import httpx
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa

GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
_CACHE_CONTROL_MAX_AGE = re.compile(r"(?:^|,)\s*max-age=(\d+)", re.IGNORECASE)
_jwks_lock = threading.Lock()
_jwks: dict[str, dict[str, Any]] = {}
_jwks_expires_at = 0.0


class GoogleIdentityError(ValueError):
    """The supplied token is malformed, expired, or not for this application."""


class GoogleKeysUnavailable(ConnectionError):
    """Google's signing keys could not be retrieved or parsed."""


def _decode_segment(value: str) -> bytes:
    if not value or not re.fullmatch(r"[A-Za-z0-9_-]+", value):
        raise GoogleIdentityError("Malformed ID token.")
    try:
        return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))
    except (ValueError, binascii.Error) as exc:
        raise GoogleIdentityError("Malformed ID token.") from exc


def _load_google_jwks(*, force_refresh: bool = False) -> dict[str, dict[str, Any]]:
    global _jwks, _jwks_expires_at
    now = time.monotonic()
    if not force_refresh and _jwks and now < _jwks_expires_at:
        return _jwks

    with _jwks_lock:
        now = time.monotonic()
        if not force_refresh and _jwks and now < _jwks_expires_at:
            return _jwks
        try:
            response = httpx.get(GOOGLE_JWKS_URL, timeout=5.0, follow_redirects=False)
            response.raise_for_status()
            if len(response.content) > 64_000:
                raise GoogleKeysUnavailable("Google signing-key response is too large.")
            body = response.json()
            keys = body.get("keys") if isinstance(body, dict) else None
            parsed = {
                item["kid"]: item
                for item in keys or []
                if isinstance(item, dict)
                and isinstance(item.get("kid"), str)
                and item.get("kty") == "RSA"
                and item.get("alg", "RS256") == "RS256"
                and isinstance(item.get("n"), str)
                and isinstance(item.get("e"), str)
            }
            if not parsed:
                raise GoogleKeysUnavailable("Google signing-key response was invalid.")
        except GoogleKeysUnavailable:
            raise
        except (httpx.HTTPError, ValueError, TypeError) as exc:
            raise GoogleKeysUnavailable("Google signing keys are temporarily unavailable.") from exc

        cache_control = response.headers.get("cache-control", "")
        match = _CACHE_CONTROL_MAX_AGE.search(cache_control)
        cache_seconds = int(match.group(1)) if match else 300
        _jwks = parsed
        _jwks_expires_at = time.monotonic() + max(60, min(cache_seconds, 3600))
        return _jwks


def verify_google_id_token(token: str, audience: str) -> dict[str, Any]:
    """Verify the JWS signature and required OIDC claims for a Google ID token."""
    if not audience:
        raise GoogleKeysUnavailable("Google sign-in is not configured.")
    if len(token) > 8192:
        raise GoogleIdentityError("Malformed ID token.")

    parts = token.split(".")
    if len(parts) != 3:
        raise GoogleIdentityError("Malformed ID token.")
    header_bytes, payload_bytes, signature = (_decode_segment(part) for part in parts)
    try:
        header = json.loads(header_bytes)
        claims = json.loads(payload_bytes)
    except (json.JSONDecodeError, UnicodeDecodeError) as exc:
        raise GoogleIdentityError("Malformed ID token.") from exc
    if not isinstance(header, dict) or not isinstance(claims, dict):
        raise GoogleIdentityError("Malformed ID token.")
    if header.get("alg") != "RS256" or not isinstance(header.get("kid"), str):
        raise GoogleIdentityError("Unsupported ID token signature.")

    key_data = _load_google_jwks().get(header["kid"])
    if key_data is None:
        key_data = _load_google_jwks(force_refresh=True).get(header["kid"])
    if key_data is None:
        raise GoogleIdentityError("Unknown Google signing key.")

    try:
        modulus = int.from_bytes(_decode_segment(key_data["n"]), "big")
        exponent = int.from_bytes(_decode_segment(key_data["e"]), "big")
        public_key = rsa.RSAPublicNumbers(exponent, modulus).public_key()
        if public_key.key_size < 2048:
            raise GoogleIdentityError("Google signing key is too small.")
        public_key.verify(
            signature,
            f"{parts[0]}.{parts[1]}".encode("ascii"),
            padding.PKCS1v15(),
            hashes.SHA256(),
        )
    except InvalidSignature as exc:
        raise GoogleIdentityError("Invalid Google token signature.") from exc
    except (KeyError, ValueError, TypeError) as exc:
        raise GoogleIdentityError("Invalid Google signing key.") from exc

    now = time.time()
    expiry = claims.get("exp")
    issued_at = claims.get("iat")
    not_before = claims.get("nbf", 0)
    if (
        not isinstance(expiry, (int, float))
        or isinstance(expiry, bool)
        or not isinstance(issued_at, (int, float))
        or isinstance(issued_at, bool)
        or not isinstance(not_before, (int, float))
        or isinstance(not_before, bool)
        or expiry <= now
        or issued_at > now + 60
        or not_before > now + 60
    ):
        raise GoogleIdentityError("Google ID token is expired or not yet valid.")

    issuer = claims.get("iss")
    token_audience = claims.get("aud")
    audience_matches = token_audience == audience
    if isinstance(token_audience, list):
        audience_matches = audience in token_audience and claims.get("azp") == audience
    if (
        issuer not in {"accounts.google.com", "https://accounts.google.com"}
        or not audience_matches
        or ("azp" in claims and claims["azp"] != audience)
        or not isinstance(claims.get("sub"), str)
        or not claims["sub"]
    ):
        raise GoogleIdentityError("Google ID token is not for this application.")
    return claims
