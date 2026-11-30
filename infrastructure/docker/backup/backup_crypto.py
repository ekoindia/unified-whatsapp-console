#!/usr/bin/env python3
"""Versioned streaming AES-GCM container for PostgreSQL backup files."""

from __future__ import annotations

import os
import struct
import sys
from hashlib import scrypt
from pathlib import Path

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

MAGIC = b"WAPPBK01"
SALT_SIZE = 16
NONCE_PREFIX_SIZE = 4
NONCE_SIZE = 12
TAG_SIZE = 16
CHUNK_SIZE = 1024 * 1024
HEADER_SIZE = len(MAGIC) + SALT_SIZE + NONCE_PREFIX_SIZE
MAX_CIPHERTEXT_SIZE = CHUNK_SIZE + TAG_SIZE


def derive_key(passphrase: str, salt: bytes) -> bytes:
    secret = passphrase.encode("utf-8")
    if len(secret) < 32:
        raise ValueError("BACKUP_ENCRYPTION_KEY must contain at least 32 bytes")
    return scrypt(secret, salt=salt, n=2**15, r=8, p=1, maxmem=64 * 1024 * 1024, dklen=32)


def nonce(prefix: bytes, counter: int) -> bytes:
    if counter >= 2**64:
        raise ValueError("backup contains too many chunks")
    return prefix + counter.to_bytes(8, "big")


def encrypt(source: Path, destination: Path, passphrase: str) -> None:
    salt = os.urandom(SALT_SIZE)
    prefix = os.urandom(NONCE_PREFIX_SIZE)
    header = MAGIC + salt + prefix
    cipher = AESGCM(derive_key(passphrase, salt))
    count = total = 0

    with source.open("rb") as src, destination.open("xb") as dst:
        os.chmod(destination, 0o600)
        dst.write(header)
        while chunk := src.read(CHUNK_SIZE):
            encrypted = cipher.encrypt(nonce(prefix, count), chunk, header + count.to_bytes(8, "big"))
            dst.write(struct.pack(">I", len(encrypted)))
            dst.write(encrypted)
            count += 1
            total += len(chunk)

        final_aad = header + b"final" + count.to_bytes(8, "big") + total.to_bytes(8, "big")
        final_tag = cipher.encrypt(nonce(prefix, count), b"", final_aad)
        dst.write(struct.pack(">I", 0))
        dst.write(count.to_bytes(8, "big"))
        dst.write(total.to_bytes(8, "big"))
        dst.write(final_tag)
        dst.flush()
        os.fsync(dst.fileno())


def read_exact(stream, length: int) -> bytes:
    data = stream.read(length)
    if len(data) != length:
        raise ValueError("truncated encrypted backup")
    return data


def decrypt(source: Path, destination: Path, passphrase: str) -> None:
    with source.open("rb") as src:
        header = read_exact(src, HEADER_SIZE)
        if header[: len(MAGIC)] != MAGIC:
            raise ValueError("unsupported encrypted backup format")
        salt = header[len(MAGIC) : len(MAGIC) + SALT_SIZE]
        prefix = header[-NONCE_PREFIX_SIZE:]
        cipher = AESGCM(derive_key(passphrase, salt))
        count = total = 0

        with destination.open("xb") as dst:
            os.chmod(destination, 0o600)
            while True:
                frame_size = struct.unpack(">I", read_exact(src, 4))[0]
                if frame_size == 0:
                    expected_count = int.from_bytes(read_exact(src, 8), "big")
                    expected_total = int.from_bytes(read_exact(src, 8), "big")
                    tag = read_exact(src, TAG_SIZE)
                    final_aad = header + b"final" + count.to_bytes(8, "big") + total.to_bytes(8, "big")
                    cipher.decrypt(nonce(prefix, count), tag, final_aad)
                    if (count, total) != (expected_count, expected_total) or src.read(1):
                        raise ValueError("encrypted backup final record is invalid")
                    break
                if frame_size < TAG_SIZE or frame_size > MAX_CIPHERTEXT_SIZE:
                    raise ValueError("encrypted backup chunk length is invalid")
                encrypted = read_exact(src, frame_size)
                chunk = cipher.decrypt(
                    nonce(prefix, count), encrypted, header + count.to_bytes(8, "big")
                )
                dst.write(chunk)
                count += 1
                total += len(chunk)
            dst.flush()
            os.fsync(dst.fileno())


def main() -> int:
    if len(sys.argv) != 4 or sys.argv[1] not in {"encrypt", "decrypt"}:
        print("usage: backup_crypto.py encrypt|decrypt INPUT OUTPUT", file=sys.stderr)
        return 2
    passphrase = os.environ.get("BACKUP_ENCRYPTION_KEY", "")
    try:
        operation, source, destination = sys.argv[1:]
        if operation == "encrypt":
            encrypt(Path(source), Path(destination), passphrase)
        else:
            decrypt(Path(source), Path(destination), passphrase)
    except Exception as exc:
        Path(sys.argv[3]).unlink(missing_ok=True)
        print(f"backup {sys.argv[1]} failed: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
