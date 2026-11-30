# postgres:17-alpine already carries the matching pg_dump/pg_restore for the
# server it backs up. The only thing it's missing for this service is
# `openssl` (encryption at rest) - everything else (awk, sha256sum, psql,
# pg_isready) is already in the base image.
FROM postgres:17-alpine
RUN apk add --no-cache openssl python3 py3-cryptography
COPY entrypoint.sh restore.sh healthcheck.sh backup_crypto.py /
RUN chmod +x /entrypoint.sh /restore.sh /healthcheck.sh /backup_crypto.py
ENTRYPOINT ["/entrypoint.sh"]
