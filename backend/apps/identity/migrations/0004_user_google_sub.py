from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("identity", "0003_totp_device_and_recovery_codes")]

    operations = [
        migrations.AddField(
            model_name="user",
            name="google_sub",
            field=models.CharField(blank=True, max_length=255, null=True, unique=True),
        ),
    ]
