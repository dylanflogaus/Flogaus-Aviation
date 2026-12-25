# Application curriculum data

`curriculum.json` is the versioned, machine-readable layer used by the
dashboard. It is curated from the instructor handbook in
`cfi-pilot-curriculum/` and keeps the original lesson IDs, phases, ACS areas,
requirement fields, risk controls, completion standards, and source paths.

The data is seeded into Django with:

```sh
docker compose run --rm api python manage.py seed_curriculum
```

This file does not replace current FAA material. The eCFR, current ACS,
aircraft documents, local procedures, original logbook, and instructor
judgment control any actual training or certification decision.
