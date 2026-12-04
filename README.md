# Dos Mañanas (`Dos Mañanas — Two Mornings`)

Estudio interactivo móvil y desktop (ES / EN) para preparar **Navidad (25 dic)** y **Reyes (6 ene)** en 45 segundos: carta distinta por hermano con voz (propia o narrada), radar vectorial hasta su ciudad, certificado imprimible con lacre y QR privado (`/v/<id>`), fotomontaje nocturno y bóveda de imprimibles A4.

## Desarrollo local

```bash
npm install
npm run dev
```

## Validación y pruebas

```bash
npm run lint
npm run check:forbidden
npm run test:functions
VITE_LEGAL_CUIT="20-12345678-9" npm run build
npm run test:e2e
```

## Despliegue en Cloudflare Pages

- **Build Command:** `npm run build`
- **Build Output Directory:** `dist`
- **KV Namespace Binding:** `PASES` (en **Settings → Functions → KV namespace bindings**)
- **Variables de entorno:** ver `.env.example` (`GUMROAD_PRODUCT_ID_UNO`, `GUMROAD_PRODUCT_ID_FAMILIAR`, `GUMROAD_PRODUCT_ID_CASA`, `SESSION_SECRET`, `VITE_GUMROAD_URL_UNO`, `VITE_GUMROAD_URL_FAMILIAR`, `VITE_GUMROAD_URL_CASA`, `VITE_LEGAL_NAME`, `VITE_LEGAL_CUIT`, `VITE_LEGAL_ADDRESS`, `VITE_SUPPORT_EMAIL`, y opcionales `GOOGLE_TTS_API_KEY`, `VITE_GA_MEASUREMENT_ID`).

Las rutas del servidor viven en `functions/` (`functions/api/*` y `functions/v/[id].ts`), acompañadas de `public/_redirects` y `public/_headers`.
