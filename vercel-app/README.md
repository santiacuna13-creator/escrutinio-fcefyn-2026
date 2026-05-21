# Escrutinio FCEFyN 2026 — Dashboard online con sincronización

Versión del dashboard de escrutinio con **sincronización en tiempo real** entre múltiples
computadoras vía Vercel KV (Redis hosted). Pensado para 1-2 personas cargando en simultáneo
desde dos compus distintas.

## Cómo funciona

- `public/index.html` — Dashboard (mismo HTML del offline + lógica de sincronización)
- `api/state.js` — Endpoint serverless (`GET` / `POST` / `DELETE` `/api/state`)
- Cada 3 segundos cada navegador hace `GET /api/state` para chequear si hay cambios
- Al guardar una mesa, hace `POST /api/state` para empujar el cambio al resto
- Fallback automático a `localStorage` si pierde conexión (modo offline)
- El badge arriba a la derecha muestra el estado:
  - 🟢 Verde = sincronizado
  - 🟡 Amarillo = sincronizando ahora
  - 🔴 Rojo = sin conexión / error

## Deploy a Vercel — paso a paso

### Prerrequisitos

- Cuenta gratuita en [vercel.com](https://vercel.com) (podés iniciar sesión con GitHub)
- [Node.js](https://nodejs.org) instalado (cualquier versión 18+)

### 1) Instalar Vercel CLI

Abrí una terminal en esta carpeta (`vercel-app/`) y corré:

```bash
npm install -g vercel
npm install
```

### 2) Login

```bash
vercel login
```

Te pide email, te manda un link de confirmación, hacés clic y listo.

### 3) Primer deploy (crea el proyecto)

```bash
vercel
```

Te va a preguntar:

- **Set up and deploy?** → `Y`
- **Which scope?** → tu cuenta personal
- **Link to existing project?** → `N`
- **What's your project name?** → `escrutinio-fcefyn-2026` (o lo que prefieras)
- **In which directory is your code located?** → `./` (enter)
- **Want to modify settings?** → `N`

Cuando termina te da una URL tipo `https://escrutinio-fcefyn-2026-abc123.vercel.app`.
Esa URL ya muestra el dashboard, pero **todavía sin sincronización** (el badge dice rojo).
Hay que agregar Vercel KV.

### 4) Agregar Vercel KV (la base de datos compartida)

1. Andá a [vercel.com/dashboard](https://vercel.com/dashboard) → tu proyecto → tab **Storage**
2. Hacé clic en **Create Database** → elegí **KV** (o **Upstash for Redis** si KV no aparece — funciona igual)
3. Nombre: `escrutinio-kv` (o lo que quieras) · Región: la más cercana a Argentina (`São Paulo` o `Washington`)
4. Hacé clic en **Connect Project** → seleccioná tu proyecto del escrutinio
5. Vercel inyecta automáticamente las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`

### 5) Re-deploy para que use el KV

```bash
vercel --prod
```

Esto sube la versión final a producción. La URL final será algo como
`https://escrutinio-fcefyn-2026.vercel.app` (sin el sufijo `-abc123`).

### 6) Compartir el link con los fiscales

Mandá esa URL por WhatsApp. Cada fiscal la abre en su navegador, escribe su nombre en
el cuadrito arriba (para auditoría) y empieza a cargar. Lo que carga uno aparece en
los demás en ~3 segundos.

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `vercel dev` | Probar localmente (http://localhost:3000) antes de deployar |
| `vercel` | Deploy preview (URL temporal) |
| `vercel --prod` | Deploy a producción (URL final fija) |
| `vercel logs` | Ver logs de la API en vivo |
| `vercel env ls` | Listar variables de entorno configuradas |

## Resetear el estado en producción

Si querés borrar TODO el estado del servidor (por ejemplo después de hacer pruebas):

```bash
curl -X DELETE https://TU-URL.vercel.app/api/state \
  -H "x-reset-token: CONFIRMAR_BORRADO_TOTAL"
```

O directamente desde el dashboard → botón "🗑️ Borrar todo" (pero eso solo borra el
navegador local, no el servidor. Para borrar también el servidor, usar el curl).

## Modo offline (si Vercel está caído)

Si la URL de Vercel no responde, el dashboard sigue funcionando con localStorage. Los
fiscales pueden seguir cargando y cuando vuelva la conexión, hacen click en
"🔄 Sincronizar" o se sincroniza solo al próximo polling.

## Límites del plan gratuito de Vercel

- **Funciones serverless**: 100.000 invocaciones / mes → con polling cada 3 seg y 2
  fiscales son 1.728.000 al mes. Pero Vercel solo cuenta invocaciones reales y por
  default cachea. Para 1 día de elección, no hay problema.
- **Vercel KV**: 30.000 comandos / mes (free tier). Más que suficiente para 1 día.
- **Bandwidth**: 100 GB / mes. Sobra muchísimo.

## Archivos del proyecto

```
vercel-app/
├── README.md          ← este archivo
├── package.json       ← dependencias (Vercel KV SDK)
├── vercel.json        ← config del deploy
├── api/
│   └── state.js       ← endpoint serverless
└── public/
    └── index.html     ← dashboard (autocontenido)
```

## Troubleshooting

**El badge dice "Sin conexión" siempre.**
→ Probablemente no agregaste Vercel KV o el deploy no incluyó las variables.
Andá al dashboard de Vercel → tu proyecto → Settings → Environment Variables y
verificá que estén `KV_REST_API_URL` y `KV_REST_API_TOKEN`. Si no están, repetí paso 4.

**Cargo una mesa y el otro fiscal no la ve.**
→ Esperá 3-5 segundos (el polling). Si pasa más, probá click en "🔄 Sincronizar" en
ambas compus. Verificá que ambas estén con el badge verde.

**Quiero usar el dashboard SIN sincronización (solo offline).**
→ Editá `public/index.html`, buscá `const SYNC_ENABLED = true;` y cambialo a `false`.
Re-deploy con `vercel --prod`.
