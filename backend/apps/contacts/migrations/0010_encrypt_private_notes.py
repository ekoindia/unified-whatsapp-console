from django.db import migrations
from core.fields import EncryptedTextField


def encrypt_values(apps, schema_editor):
    from core import crypto

    connection = schema_editor.connection
    for table, column in (("contacts_contact", "notes"), ("contacts_contactnote", "body")):
        qtable = connection.ops.quote_name(table)
        qcolumn = connection.ops.quote_name(column)
        qpk = connection.ops.quote_name("id")
        with connection.cursor() as reader, connection.cursor() as writer:
            reader.execute(f"SELECT {qpk}, {qcolumn} FROM {qtable} WHERE {qcolumn} <> ''")
            while rows := reader.fetchmany(500):
                encrypted = [(crypto.encrypt(value).decode("ascii"), pk) for pk, value in rows]
                writer.executemany(
                    f"UPDATE {qtable} SET {qcolumn} = %s WHERE {qpk} = %s", encrypted
                )


def decrypt_values(apps, schema_editor):
    from core import crypto

    connection = schema_editor.connection
    for table, column in (("contacts_contact", "notes"), ("contacts_contactnote", "body")):
        qtable = connection.ops.quote_name(table)
        qcolumn = connection.ops.quote_name(column)
        qpk = connection.ops.quote_name("id")
        with connection.cursor() as reader, connection.cursor() as writer:
            reader.execute(f"SELECT {qpk}, {qcolumn} FROM {qtable} WHERE {qcolumn} <> ''")
            while rows := reader.fetchmany(500):
                plain = [(crypto.decrypt(value.encode("ascii")), pk) for pk, value in rows]
                writer.executemany(
                    f"UPDATE {qtable} SET {qcolumn} = %s WHERE {qpk} = %s", plain
                )


class Migration(migrations.Migration):
    dependencies = [("contacts", "0009_contact_erased_at")]

    operations = [
        migrations.RunPython(encrypt_values, decrypt_values),
        migrations.AlterField(
            model_name="contact",
            name="notes",
            field=EncryptedTextField(blank=True),
        ),
        migrations.AlterField(
            model_name="contactnote",
            name="body",
            field=EncryptedTextField(max_length=5000),
        ),
    ]
