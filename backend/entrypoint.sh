#!/bin/sh
set -eu

python manage.py migrate --noinput
python manage.py seed_curriculum

if [ "$#" -gt 0 ]; then
  exec "$@"
fi

if [ "${DJANGO_DEBUG:-false}" = "true" ]; then
  exec python manage.py runserver 0.0.0.0:8000
fi

exec gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers "${GUNICORN_WORKERS:-2}" \
  --timeout "${GUNICORN_TIMEOUT:-60}"
