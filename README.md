# Bodega Gladys Inventory

Sistema de Inventario Inteligente para Bodega Gladys, desarrollado como proyecto final del curso **Innovación y Transformación Digital** de la Universidad Tecnológica del Perú (UTP) — Grupo 5.

## Acceso al sistema — Evaluación docente

**Aplicación web:** https://bodega-gladys-inventory.vercel.app

### Credenciales de acceso

| Campo              | Información                          |
| ------------------ | ------------------------------------ |
| Correo electrónico | adilsoncarden04@gmail.com            |
| Contraseña         | Proporcionada al docente por privado |

### Instrucciones de acceso

1. Ingresar al enlace de la aplicación.
2. Iniciar sesión con las credenciales proporcionadas.
3. Explorar los módulos disponibles: Productos, Compras, Ventas, Inventario y Predicciones.

**Nota:** El sistema no permite el registro público de usuarios. El acceso requiere una cuenta previamente autorizada.

---

## Descripción del proyecto

Bodega Gladys Inventory es un MVP universitario que busca facilitar el control y la gestión del inventario de una MiPYME.

La aplicación permite organizar productos, registrar operaciones comerciales, consultar movimientos de inventario y utilizar Machine Learning para estimar la demanda de productos.

El proyecto se desarrolló progresivamente mediante cuatro etapas:

- **APF1:** Diagnóstico e identificación del problema.
- **APF2:** Desarrollo del producto mínimo viable (MVP).
- **APF3:** Incorporación de Machine Learning.
- **PROY:** Integración y presentación de la solución final.

### Tecnologías utilizadas

- Next.js
- TypeScript
- Tailwind CSS
- PostgreSQL en Neon
- Drizzle ORM
- Python y FastAPI
- Ridge Regression
- Vercel

---

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and configure `DATABASE_URL` with the approved Neon Production endpoint. Set the matching `PRODUCTION_NEON_ENDPOINT_HOST` and `PRODUCTION_NEON_ENDPOINT_ID` values.

3. Run the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Database

Generate a versioned migration from the Drizzle schema:

```bash
npm run db:generate
```

After configuring `DATABASE_URL` for the approved Neon Production `main` branch, verify the connection without writing data:

```bash
npm run db:verify:production
```

The verification is read-only and fails closed when the URL hostname or Neon endpoint identity does not match the configured Production identity.

Applying an existing migration remains an explicit, separately reviewed operation:

```bash
npm run db:migrate
```

Never commit `.env.local` or any credential.

### Staging migration preflight

Staging migrations require an endpoint hostname supplied independently of `.env.staging.local`.

The preflight is read-only and must report `NOT_APPLIED` before a migration can be attempted:

```bash
STAGING_NEON_ENDPOINT_HOST='ep-<staging-endpoint>.neon.tech' npm run db:migrate:staging:preflight
```

After reviewing the preflight output, the direct staging migration command is:

```bash
STAGING_NEON_ENDPOINT_HOST='ep-<staging-endpoint>.neon.tech' npm run db:migrate:staging:direct
```

The direct command was designed for staging only. It is not a replacement for `npm run db:migrate`, and it must not be run until the read-only preflight has passed.

Never put `STAGING_NEON_ENDPOINT_HOST` or database credentials in a committed file.

### Staging integration tests

The integration suite is opt-in.

It first requires migration `0001` to be reported as `APPLIED`, then creates uniquely named disposable products and cleans their movements and products after each test:

```bash
STAGING_NEON_ENDPOINT_HOST='ep-<staging-endpoint>.neon.tech' npm run db:test:staging
```

The normal `npm test` command does not run this suite.

### Synthetic simulation data

The simulator and validator remain local-only and preserve `SYNTHETIC` provenance in their generated files.

The database importer is intentionally staging-only; it must not be pointed at Production.

The provenance migration `drizzle/0003_great_kang.sql` adds `REAL`, `SYNTHETIC`, and `UNCLASSIFIED`, preserves historical rows as `UNCLASSIFIED`, and protects cross-origin references and stock changes.

Before importing synthetic data, confirm the migration state and use only an explicitly approved import procedure.

Do not run the legacy staging-only importer against Production.

## Authentication limitation

The application intentionally exposes no public registration UI.

Neon Auth is currently beta and does not yet support fully restricted service-level sign-ups; this is a known MVP technical limitation.

## Pronóstico ML (APF3)

La página protegida `/predicciones` permite consultar el componente de Machine Learning.

El proyecto también contiene el artefacto offline validado en `ml/artifacts/forecast.json`.

Para reproducir el flujo de preparación y entrenamiento con un conjunto de datos autorizado, inicia la aplicación con una sesión autenticada y ejecuta:

```bash
mkdir -p ml/data
curl -L -o ml/data/ventas.csv http://localhost:3000/api/export/ml-sales
python ml/prepare_dataset.py --input ml/data/ventas.csv --output ml/data/daily_sales.csv
python ml/train.py --input ml/data/daily_sales.csv --artifact ml/artifacts/forecast.json --metrics ml/artifacts/metrics.json
npm run ml:test
```

Consulta `ml/README.md` y `docs/APF3-ML.md` para supuestos, métricas, límites y el modo sintético claramente marcado como DEMO.

La especificación de catálogo y reglas de simulación de Fase A está en `docs/phase-a-simulation.md`.

Su periodo comprende exclusivamente del 1 de agosto al 31 de octubre de 2026.

### Inferencia APF3 en runtime

`/api/predictions` llama al servicio FastAPI privado de APF3.

Requiere tener aplicada la migración `drizzle/0004_apf3_prediction_audits.sql` y preparar Python:

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r ml/requirements.txt -r python/requirements.txt
export APF3_INTERNAL_SECRET='local-only-secret'
uvicorn python.app:app --host 127.0.0.1 --port 8000

# En otra terminal, con la misma variable APF3_INTERNAL_SECRET:
npm run dev
```

La inferencia solo acepta productos `SYNTHETIC` y utiliza el corte `2026-10-31`.

Cada intento guarda:

- Features utilizadas.
- Salida de la predicción.
- Hash SHA-256.
- Versión del modelo.
- Origen de los datos.
- Estado de la solicitud.

No se ejecutan migraciones automáticamente.

En Vercel, el binding `APF3_SERVICE_URL` conecta Next.js con el servicio Python sin una ruta pública.

`APF3_INTERNAL_SECRET` debe configurarse en ambos servicios y nunca en el navegador.

La simulación comercial local de Fase B, sus comandos y validaciones están documentados en `docs/phase-b-simulation.md`.

---

## Limitaciones del proyecto

- Los datos utilizados para entrenar el modelo Ridge son sintéticos.
- La predicción estima unidades vendidas durante los próximos siete días.
- Todavía está pendiente la validación externa con registros reales autorizados.
- No se ha demostrado una reducción real de las revisiones manuales.
- El modelo no se reentrena automáticamente después de cada venta.
- La integración entre el catálogo operativo y el catálogo sintético continúa en mejora.

## Objetivo final

Demostrar cómo una solución digital de inventario, complementada con Machine Learning, puede apoyar la organización de productos y la toma de decisiones en una MiPYME.

**Proyecto académico — Universidad Tecnológica del Perú — Grupo 5.**
