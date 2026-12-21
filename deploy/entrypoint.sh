#!/bin/sh
set -eu

# Render supplies separate connection fields; local environments can use DATABASE_URL.
if [ -z "${DATABASE_URL:-}" ]; then
  : "${PGHOST:?Set PGHOST or provide a JDBC DATABASE_URL}"
  : "${PGPORT:?Set PGPORT or provide a JDBC DATABASE_URL}"
  : "${PGDATABASE:?Set PGDATABASE or provide a JDBC DATABASE_URL}"
  DATABASE_URL="jdbc:postgresql://${PGHOST}:${PGPORT}/${PGDATABASE}"
  export DATABASE_URL
fi
case "$DATABASE_URL" in
  jdbc:postgresql://*) ;;
  *) echo 'DATABASE_URL must be a PostgreSQL JDBC URL.' >&2; exit 1 ;;
esac
: "${POSTGRES_USER:?Set POSTGRES_USER}"
: "${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD}"
exec java -jar /app/app.jar
