# 3D Product Viewer — Technical Document

> Full-stack MERN + Three.js application for uploading, inspecting, customizing, annotating, and saving 3D product viewer configurations.

---

## 1. Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["Frontend (Vercel — Vite + React 19)"]
        UI["HomePage + ControlPanel + SavedConfigs"]
        Ctx["ViewerContext (Axios + Toast)"]
        VC["ViewerCanvas + HotspotOverlay"]
        Three["useThreeViewer (Three.js 0.188 + OrbitControls + GLTFLoader + RoomEnvironment)"]
        Sample["public/models/sample-product.glb"]
    end

    subgraph Server["Backend (Render — Express 5)"]
        App["app.js (CORS, Trust Proxy, Error Handler)"]
        Multer["multer.middleware.js (.glb/.gltf, 25 MB)"]
        Static["GET /uploads/* (MIME + CORP headers)"]
        Ctrl["model & setting controllers"]
        Disk[("server/public/uploads/ (ephemeral on free tier)")]
    end

    subgraph DB["Database (MongoDB Atlas)"]
        Atlas[("DB: product-viewer\nCollection: settings")]
    end

    UI --> Ctx
    UI --> VC
    VC --> Three
    Three -. "default load" .-> Sample
    Three -- "GLB/GLTF fetch" --> Static
    Ctx -- "POST /api/models/upload" --> App
    Ctx -- "GET / POST / DELETE /api/settings" --> App
    App --> Multer --> Disk
    App --> Static --> Disk
    App --> Ctrl --> Atlas
```

- **Data flow:** On startup, the client renders `sample-product.glb` immediately and fetches saved presets from `GET /api/settings`. Uploading a file sends `multipart/form-data` (`model`) to `/api/models/upload`, persists the file under `/uploads`, and loads the returned `modelUrl` directly in `GLTFLoader`. Saving serializes viewer state into MongoDB; clicking any saved preset restores the model, color, wireframe, material overrides, environment mode, and hotspots.

---

## 2. Tech Stack

| Layer | Technology | Version | Purpose |
| --- | --- | --- | --- |
| UI Framework | React + Vite | `19.2` / `7.3` | Component model, fast dev server, optimized production bundle |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `4.2` | Utility-first responsive desktop sidebar / mobile drawer |
| 3D Engine | Three.js | `0.188` | WebGL rendering, `OrbitControls`, `GLTFLoader`, `RoomEnvironment`, `PMREMGenerator`, `Raycaster` |
| HTTP & UX | Axios, `react-hot-toast`, `lucide-react` | `1.13` / `2.6` / `1.97` | API client with cold-start handling, notifications, crisp icons |
| Backend API | Node.js (ESM) + Express | `20+` / `5.2` | REST endpoints, static `/uploads` serving, unified error handling |
| File Uploads | Multer | `2.1` | Disk storage, extension filtering, 25 MB size enforcement |
| Database | MongoDB + Mongoose | `9.3` | Schema validation and persistence (`product-viewer`) |
| Hosting | Vercel + Render + MongoDB Atlas | — | SPA hosting, API server, managed cloud database |

---

## 3. Important Decisions

### 3.1 Vanilla Three.js vs. React Three Fiber (R3F)
Chosen **vanilla Three.js** inside a dedicated `useThreeViewer` hook instead of React Three Fiber:
- **React 19 compatibility & lean bundle:** Zero extra reconciler layer or peer-dependency lag against React 19 and Three.js `0.188`.
- **Imperative precision:** Direct control over `WebGLRenderer`, `ACESFilmicToneMapping`, `ResizeObserver` (`setSize(w, h, false)` to avoid flex feedback loops), lazy `PMREMGenerator` creation, and `StrictMode` mount/unmount cycles.
- **60 fps hotspot projection:** World anchors project directly onto registered DOM pin elements inside `requestAnimationFrame` using `translate3d`, eliminating 60 Hz React re-renders.
- **Trade-off:** More explicit setup/cleanup boilerplate than R3F's declarative JSX, mitigated by isolating engine code cleanly inside `src/hooks/useThreeViewer.js` and `src/lib/threeHelpers.js`.

### 3.2 `Box3` Auto-Centering, Caching & Resource Disposal
- **Normalization (`centerAndScaleModel`):** Computes `Box3` bounds, uniformly scales by `2.4 / maxDim`, and centers the model at `(0, 0, 0)` so arbitrary third-party assets frame cleanly and orbit symmetrically.
- **Leak prevention (`disposeObject3D`):** Deduplicates shared geometries, materials, and textures via `Set` before disposing on model swap and unmount. In-flight `GLTFLoader` calls are guarded by `loadRequestIdRef` and `isDisposedRef` so stale scenes dispose immediately instead of overwriting newer uploads.
- **Exact material reset:** `cacheOriginalMaterials` clones each unique material's original `color`, `metalness`, and `roughness` on load before any edits. Tint applies `lerp(tintColor, 0.55)` to preserve multi-part contrast on dark meshes; clearing a field or clicking **Reset Materials** restores exact cached values.
- **Built-in HDRI:** Uses Three.js `RoomEnvironment` + `PMREMGenerator` generated lazily once per viewer mount and disposed on unmount—zero external `.hdr` network fetches or CORS failures.

### 3.3 Multer Local Storage + Render Ephemeral Disk vs. S3 / R2
- **Chosen approach:** Multer `diskStorage` writing to `server/public/uploads/` with unique sanitized filenames (`Date.now() + safeName + ext`), strict `.glb`/`.gltf` extension filter, 25 MB limit (`413` on overflow), `model/gltf-binary` / `model/gltf+json` MIME types, `Cross-Origin-Resource-Policy: cross-origin`, and `X-Content-Type-Options: nosniff`. Keeps local setup and assignment review credential-free.
- **Trade-off:** On Render's free tier, the filesystem is **ephemeral**—uploaded files disappear after service restarts or redeploys, while MongoDB preset documents remain.
- **Production migration path:** Swap only `multer.middleware.js` and `model.controller.js` to stream uploads to **AWS S3**, **Cloudflare R2**, or **Cloudinary** (ideally via presigned PUT URLs so 25 MB binaries bypass the Node server), storing the durable CDN URL in `modelUrl`.

### 3.4 `.glb` vs. Multi-File `.gltf`
Both `.glb` and `.gltf` extensions are accepted, but **self-contained `.glb` is explicitly recommended** in the UI: a `.glb` packs geometry, materials, and textures into one binary HTTP request with zero broken links. Multi-file `.gltf` scenes referencing external `.bin` or texture files fail when uploaded individually under timestamped filenames unless assets are embedded as data URIs.

### 3.5 MongoDB Schema (`Setting` — `server/src/models/setting.model.js`)

| Field | Type / Constraint | Purpose |
| --- | --- | --- |
| `name` | `String`, trim, default `"Untitled Configuration"` | Human-readable preset title |
| `modelName`, `modelUrl` | `String`, required, trim | Display name and asset URL (relative sample or uploaded URL) |
| `backgroundColor` | `String`, required, `/^#[0-9A-Fa-f]{6}$/` | Validated hex canvas color |
| `wireframeMode` | `Boolean`, default `false` | Mesh wireframe toggle |
| `materialOptions` | `{ tint, metalness [0–1], roughness [0–1] }`, `_id: false`, optional | Omitted when no material overrides are active |
| `environmentMode` | `"minimal" \| "studio"`, default `"minimal"` | Lighting rig mode |
| `hotspots` | `[{ id, label, description, position: { x, y, z } }]`, `_id: false`, default `[]` | Normalized 3D pin annotations |
| `createdAt`, `updatedAt` | `timestamps: true` | Sorted descending on `GET /api/settings` |

---

## 4. Folder Structure

Mirrors `chat-app` MERN conventions (ESM server, `ApiError` / `ApiResponse` / `asyncHandler` envelopes, Vite + Tailwind v4 client, `vercel.json` SPA rewrite, no Prettier):

```text
3d-product-viewer/
├── client/
│   ├── public/models/sample-product.glb     # Embedded procedural default product
│   ├── src/
│   │   ├── components/                      # ViewerCanvas, HotspotOverlay, ControlPanel, SavedConfigs
│   │   ├── context/ViewerContext.jsx        # Axios config, viewer state, CRUD & cold-start handling
│   │   ├── hooks/useThreeViewer.js          # Three.js engine, RoomEnvironment, raycaster, cleanup
│   │   ├── lib/                             # threeHelpers.js, format.js, toastMessages.js
│   │   ├── pages/HomePage.jsx               # Responsive viewport + sidebar/drawer layout
│   │   ├── App.jsx, main.jsx, index.css
│   └── vercel.json, vite.config.js, eslint.config.js, .env.example
├── server/
│   ├── public/uploads/.gitkeep              # Local upload dir (contents gitignored)
│   ├── src/
│   │   ├── controllers/                     # model.controller.js, setting.controller.js
│   │   ├── db/index.js                      # connectDB() with { dbName: DB_NAME } for Atlas safety
│   │   ├── middlewares/multer.middleware.js # Extension filter, sanitization, 25 MB limit
│   │   ├── models/setting.model.js          # Mongoose schema
│   │   ├── routes/                          # model.routes.js, setting.routes.js
│   │   ├── utils/                           # ApiError.js, ApiResponse.js, asyncHandler.js
│   │   ├── app.js, server.js, constants.js  # trust proxy, CORS normalization, /uploads, error handler
│   └── .env.example
├── docs/                                    # screenshots/, tech-doc/TECH_DOC.md
└── README.md, .gitignore
```

---

## 5. Deployment Instructions

### 5.1 MongoDB Atlas
1. Create a free **M0 cluster** in Atlas.
2. Under **Database Access**, create a DB user (username + strong password; URL-encode special chars in passwords).
3. Under **Network Access**, allow Render egress (`0.0.0.0/0` for free-tier dynamic IPs).
4. Copy the connection string (`mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/?retryWrites=true&w=majority`). Do **not** append a DB name or worry about `?retryWrites=true`—`connectDB()` passes `{ dbName: "product-viewer" }` safely.

### 5.2 Backend — Render (Web Service)
1. Connect the GitHub repo and set **Root Directory** to `server`.
2. **Build Command:** `npm install` · **Start Command:** `npm start` · **Health Check Path:** `/api/health`.
3. Set environment variables:
   - `MONGODB_URI` = your Atlas SRV connection string
   - `BASE_URL` = your assigned Render URL (e.g., `https://your-api.onrender.com`, no trailing slash)
   - `CORS_ORIGIN` = your Vercel URL (update after Step 5.3; comma-separated if adding preview/local origins)
4. Deploy and verify `GET https://your-api.onrender.com/api/health` returns `200 { success: true }`.

### 5.3 Frontend — Vercel
1. Import the same GitHub repo and set **Root Directory** to `client`.
2. **Framework Preset:** Vite · **Build Command:** `npm run build` · **Output Directory:** `dist` (`vercel.json` handles SPA rewrites).
3. Set environment variable: `VITE_BACKEND_URL` = `https://your-api.onrender.com` (no trailing slash).
4. Deploy, then copy the live Vercel URL back into Render's `CORS_ORIGIN` env var and redeploy Render if needed.

### 5.4 Post-Deploy Smoke Check
Open the live Vercel URL, confirm `sample-product.glb` renders with zero console errors, wait out the initial Render wake-up if sleeping, then test upload → material tint / Studio HDRI / hotspot pin → save → refresh → restore → delete.
