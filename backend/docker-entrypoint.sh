#!/bin/sh
set -e

# Auto-convert Render / Railway DATABASE_URL (postgres:// or postgresql://) to Spring Boot JDBC properties
if [ -z "$DB_URL" ] && [ -n "$DATABASE_URL" ]; then
  CLEAN_URL="${DATABASE_URL#postgres://}"
  CLEAN_URL="${CLEAN_URL#postgresql://}"

  if echo "$CLEAN_URL" | grep -q "@"; then
    CREDS="${CLEAN_URL%%@*}"
    HOST_AND_DB="${CLEAN_URL#*@}"
    export DB_USERNAME="${DB_USERNAME:-${CREDS%%:*}}"
    export DB_PASSWORD="${DB_PASSWORD:-${CREDS#*:}}"
  else
    HOST_AND_DB="$CLEAN_URL"
  fi

  HOST_PART="${HOST_AND_DB%%/*}"
  DB_AND_QUERY="${HOST_AND_DB#*/}"
  DB_NAME="${DB_AND_QUERY%%\?*}"

  QUERY_PART=""
  if echo "$DB_AND_QUERY" | grep -q "\?"; then
    QUERY_PART="?${DB_AND_QUERY#*\?}"
  elif echo "$HOST_PART" | grep -q "\.render\.com"; then
    QUERY_PART="?sslmode=require"
  fi

  case "$HOST_PART" in
    *:*) JDBC_HOST="$HOST_PART" ;;
    *)   JDBC_HOST="${HOST_PART}:5432" ;;
  esac

  export DB_URL="jdbc:postgresql://${JDBC_HOST}/${DB_NAME}${QUERY_PART}"
  echo "[entrypoint] Configured DB_URL=jdbc:postgresql://${JDBC_HOST}/${DB_NAME}${QUERY_PART}"
elif [ -z "$DB_URL" ]; then
  echo "[entrypoint] WARNING: Neither DATABASE_URL nor DB_URL is set. Falling back to localhost:5432."
fi

# Auto-build https URLs when PaaS injects bare hostnames (e.g. Render fromService.host)
if [ -z "$FRONTEND_BASE_URL" ] && [ -n "$FRONTEND_HOST" ]; then
  export FRONTEND_BASE_URL="https://${FRONTEND_HOST}"
fi

if [ -z "$CORS_ALLOWED_ORIGINS" ] && [ -n "$FRONTEND_HOST" ]; then
  export CORS_ALLOWED_ORIGINS="https://${FRONTEND_HOST},http://localhost:5173"
fi

exec java -XX:MaxRAMPercentage=75.0 -jar /app/app.jar
