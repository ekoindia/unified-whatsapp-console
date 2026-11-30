"""Model fields for values that should be encrypted in the database."""

from django.db import models

from core import crypto


class EncryptedTextField(models.TextField):
    """TextField encrypted with FIELD_ENCRYPTION_KEYS before it reaches SQL.

    This field intentionally supports only null checks. Randomized ciphertext
    cannot safely support database-side text search or equality comparisons.
    """

    description = "Text encrypted with the configured application field keys"

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if value is None or value == "":
            return value
        return crypto.encrypt(value).decode("ascii")

    def from_db_value(self, value, expression, connection):
        if value is None or value == "":
            return value
        return crypto.decrypt(value.encode("ascii"))

    def get_lookup(self, lookup_name):
        if lookup_name in {"isnull"}:
            return super().get_lookup(lookup_name)
        return None

    def get_transform(self, lookup_name):
        return None
