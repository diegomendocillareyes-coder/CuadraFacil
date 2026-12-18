# CuadraFácil

PWA móvil para reemplazar el **cuaderno de ventas diario** de un puesto de mercado (cosméticos y accesorios).
Registra una venta en 2–3 toques, funciona **sin internet** y genera el **reporte del día como imagen** para enviarlo por WhatsApp.

> No lleva control de stock: todos los productos tienen disponibilidad infinita.

**Tecnologías:** React 19 · Vite · TypeScript · Tailwind CSS v4 · Supabase · Dexie (IndexedDB) · framer-motion · lucide-react · html-to-image · vite-plugin-pwa

---

## ¿Qué hace?

| Pestaña | Función |
|---|---|
| **Vender** | Buscador, productos **Fijados** arriba, botón **+ Nuevo** (crea producto sin salir), **Venta libre** (monto + descripción opcional, ej. “Base + Polvo + Esmalte”), carrito flotante con +/– y precio editable (regateo), y cierre en 1 toque con **EFECTIVO** o **YAPE**. Guarda la fecha y hora local exacta. |
| **Productos** | Catálogo con búsqueda, editar nombre/precio, fijar/desfijar y eliminar. |
| **Reportes** | Selector de fecha (hoy por defecto), buscador por producto o monto, totales Efectivo / Yape / General, lista cronológica de **todas** las ventas (filas Yape resaltadas en amarillo), **Exportar reporte en Imagen** (PNG vertical en alta resolución, letra grande) con **Compartir por WhatsApp** (Web Share API) o **Descargar PNG**, y **Copiar en texto** como respaldo. |

Flujo típico de una venta: **toque en el producto → toque en EFECTIVO/YAPE**. Listo.

---

## Estructura de carpetas

```
cuadrafacil/
├── public/                     # Iconos de la PWA (192, 512, maskable, apple-touch, favicon)
├── src/
│   ├── main.tsx                # Arranque + registro del service worker
│   ├── App.tsx                 # Sesión, cabecera con estado de sync y navegación inferior
│   ├── index.css               # Tailwind v4 + paleta (efectivo, yape, resaltador)
│   ├── types.ts                # Tipos de las tablas de Supabase
│   ├── lib/
│   │   ├── supabase.ts         # Cliente Supabase (limpia la URL si trae /rest/v1/)
│   │   ├── db.ts               # Base local Dexie (IndexedDB)
│   │   ├── sync.ts             # Motor de sincronización offline → Supabase
│   │   ├── repo.ts             # Operaciones: productos, registrar venta, ventas del día
│   │   ├── reporte.ts          # Totales, texto para WhatsApp, copiar al portapapeles
│   │   └── format.ts           # Moneda S/, fechas locales, UUID, utilidades
│   ├── hooks/                  # useAuth, useSync (online/offline), useProductos, useLiveQuery
│   ├── components/             # Login, BottomNav, Carrito, Sheet, ReporteHoja, SyncBadge, Toast…
│   └── pages/                  # Vender, Productos, Reportes
├── .env.example                # Plantilla de variables (sin claves reales)
├── .env.local                  # Tus claves (NO se sube a git)
└── vite.config.ts              # Vite + Tailwind + PWA (manifest e iconos)
```

---

## Base de datos (Supabase)

La app usa exactamente estas tablas (ya creadas, con RLS por `user_id`):

- `productos`: `id, user_id, nombre, precio, fijado, created_at`
- `ventas`: `id, user_id, total, metodo_pago ('EFECTIVO' | 'YAPE'), fecha_hora`
- `detalle_venta`: `id, venta_id, producto_id, nombre_item, cantidad, precio_unitario`

`detalle_venta.nombre_item` guarda el nombre tal como se vendió, así el historial no cambia aunque luego edites o borres el producto. En las ventas libres `producto_id` va en `null`.

---

## Flujo de datos y sincronización offline

Todo se escribe **primero en el teléfono** (IndexedDB con Dexie) y luego se sube. Así vender nunca espera a la red.

```
Toque EFECTIVO/YAPE
   │
   ▼
IndexedDB · ventasPendientes  ← 1 registro = venta completa
   { local_id (UUID), venta: {cabecera}, items: [...], cabecera_ok }
   │
   ▼  (al haber internet: al abrir la app, al volver la conexión, al volver a la app y cada 30 s)
1) Sube cambios de productos pendientes (en orden)
2) Por cada venta pendiente:
     a) INSERT en `ventas`  → espera la respuesta con su id real
        y marca cabecera_ok = true en IndexedDB
     b) recién entonces INSERT de todas sus filas en `detalle_venta` con ese id
     c) borra la venta de la cola local
```

Por qué no hay duplicados ni errores de llave foránea:

- Los `id` (UUID) de venta y de cada detalle se generan en el teléfono. Si un envío se corta y se reintenta, Supabase responde “ya existe” (código `23505`) y la app lo toma como éxito.
- La cabecera siempre existe antes que sus detalles; si se corta entre (a) y (b), el reintento salta directo al paso (b).
- Si un producto ya no existe en el servidor, el detalle se guarda igual con `producto_id = null` y su `nombre_item`.

**Productos offline:** crear, editar, fijar o eliminar también funciona sin internet (se aplica al catálogo local y se encola).

**Reportes offline:** se muestra la última copia descargada de ese día + las ventas aún pendientes (marcadas “por subir”).

**Indicador de estado** (arriba a la derecha): `En línea` · `Sin conexión` · `N por sincronizar` · `Sincronizando…`. Tócalo para forzar una sincronización.

**Sesión:** queda guardada en el teléfono. Si el token vence sin internet, puedes seguir vendiendo; al volver la conexión se renueva solo.

---

## Correr el proyecto localmente

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local   # si aún no existe, y completa tus valores
npm run dev                  # http://localhost:5173
```

Otros comandos:

```bash
npm run build      # compila TypeScript y genera /dist (con service worker)
npm run preview    # sirve /dist para probar la PWA instalada
npm run typecheck  # solo revisa tipos
```

### Variables de entorno

```
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_publica
```

> **Ojo con la URL:** `supabase-js` necesita la URL **base** del proyecto (`https://xxxx.supabase.co`), no la del REST (`…/rest/v1/`). Si pegas la del REST, la app le quita el sufijo automáticamente (`src/lib/supabase.ts`), pero lo ideal es poner la base.
>
> Usa solo la clave **pública** (publishable/anon). La seguridad la dan las políticas RLS de Supabase. Nunca pongas la `service_role` en el frontend.

### Crear tu usuario

En Supabase → **Authentication → Users → Add user**, crea el correo y contraseña de la vendedora (marca “Auto confirm”). La app no tiene registro público a propósito.

---

## Instalar en el celular

- **Android (Chrome):** abre la web → menú ⋮ → **Instalar aplicación**.
- **iPhone (Safari):** botón Compartir → **Agregar a pantalla de inicio**.

Se abre a pantalla completa con el icono de CuadraFácil y funciona sin internet después de la primera carga.

---

## Desplegar gratis

La app es estática (`/dist`), así que cualquier hosting gratuito sirve. Necesita **HTTPS** para PWA y para compartir (Vercel y Netlify ya lo dan).

### Vercel

1. Sube el proyecto a GitHub.
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio.
3. Framework: **Vite** (se detecta solo). Build: `npm run build`. Output: `dist`.
4. En **Environment Variables** agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. **Deploy**.

### Netlify

1. En [netlify.com](https://netlify.com) → **Add new site → Import an existing project** → elige el repositorio.
2. Build command: `npm run build` · Publish directory: `dist`.
3. **Site configuration → Environment variables**: agrega las dos variables `VITE_…`.
4. **Deploy**.

> Las variables `VITE_*` se incrustan al compilar: si las cambias, vuelve a desplegar.

En Supabase → **Authentication → URL Configuration**, agrega la URL de tu sitio publicado en *Site URL*.

---

## Notas

- Compartir la imagen directo a WhatsApp usa `navigator.share` con archivos (Android Chrome y iOS Safari 15+). En navegadores que no lo soportan (la mayoría de computadoras), el botón descarga el PNG.
- El PNG se genera a 1440 px de ancho (pixelRatio 2) con letra grande pensada para personas mayores.
