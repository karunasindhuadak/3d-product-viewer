# 3D Product Viewer

A full-stack MERN + Three.js interactive 3D product viewer that lets users inspect GLB/GLTF models in the browser, customize scene lighting and materials, pin 3D annotations, and persist configurations in MongoDB.

## Live Demo

- **Frontend (Vercel):** [https://3d-product-viewer-omega.vercel.app](https://3d-product-viewer-omega.vercel.app)
- **Backend Health (Render):** [https://threed-product-viewer-api-s5qp.onrender.com/api/health](https://threed-product-viewer-api-s5qp.onrender.com/api/health)
- **Technical Document:** [docs/tech-doc/TECH_DOC.md](./docs/tech-doc/TECH_DOC.md) · [PDF](./docs/tech-doc/TECH_DOC.pdf)

## Features

### Core Features
- Interactive **Three.js** viewport with damped `OrbitControls` (rotate, zoom, pan) and `Reset Camera`
- Default embedded sample product (`sample-product.glb` — procedural multi-part wireless studio speaker) ready immediately on startup
- Drag-and-drop or file-picker upload for `.glb` / `.gltf` models (max 25 MB, validated server-side with Multer; self-contained `.glb` recommended)
- Automatic `Box3` centering & scaling plus full GPU resource disposal on model swap and unmount
- Background color picker with hex readout and 5 neutral studio presets
- Wireframe mode toggle traversing all meshes and materials
- Save, browse, restore, and delete viewer configurations persisted in MongoDB (sorted newest first)
- Responsive desktop sidebar and mobile slide-over drawer with plain-English `loading → result` toast notifications (`toastMessages.js`) and 65s cold-start handling

### Bonus Features
- **Material / Texture Controls:** tint color picker (blended to preserve multi-part contrast), metalness (`0–1`), roughness (`0–1`), and exact **Reset Materials** backed by cached original snapshots
- **Studio HDRI Environment Toggle:** switch instantaneously between `Minimal` (ambient + directional rig) and `Studio HDRI` (`RoomEnvironment` + `PMREMGenerator`, zero external HDR fetches)
- **Interactive 3D Hotspots:** toggle visibility and enter raycast click-to-pin placement mode (`<= 5px` drag threshold) with Title + Description modal and 60 fps projected 2D overlay badges

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4 (`@tailwindcss/vite`), Three.js `0.188`, Axios, `react-hot-toast`, `lucide-react` |
| Backend | Node.js (ESM), Express 5, Mongoose 9, Multer 2, CORS, `dotenv` |
| Database | MongoDB (local or MongoDB Atlas, DB name: `product-viewer`) |
| Deployment | Vercel (frontend) + Render (backend) + MongoDB Atlas |

## Folder Structure

```text
3d-product-viewer/
├── client/
│   ├── public/
│   │   └── models/
│   │       └── sample-product.glb
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ControlPanel.jsx
│   │   │   ├── HotspotOverlay.jsx
│   │   │   ├── SavedConfigs.jsx
│   │   │   └── ViewerCanvas.jsx
│   │   ├── context/
│   │   │   └── ViewerContext.jsx
│   │   ├── hooks/
│   │   │   └── useThreeViewer.js
│   │   ├── lib/
│   │   │   ├── format.js
│   │   │   ├── threeHelpers.js
│   │   │   └── toastMessages.js
│   │   ├── pages/
│   │   │   └── HomePage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── server/
│   ├── public/
│   │   └── uploads/
│   │       └── .gitkeep
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── model.controller.js
│   │   │   └── setting.controller.js
│   │   ├── db/
│   │   │   └── index.js
│   │   ├── middlewares/
│   │   │   └── multer.middleware.js
│   │   ├── models/
│   │   │   └── setting.model.js
│   │   ├── routes/
│   │   │   ├── model.routes.js
│   │   │   └── setting.routes.js
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   ├── ApiResponse.js
│   │   │   └── asyncHandler.js
│   │   ├── app.js
│   │   ├── constants.js
│   │   ├── server.js
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── screenshots/
│   └── tech-doc/
│       └── TECH_DOC.md
├── .gitignore
└── README.md
```

## Local Setup

### Prerequisites
- Node.js ≥ 18 (Node 20+ recommended)
- MongoDB running locally **or** a MongoDB Atlas connection string

### 1. Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in `server/.env` and `client/.env` (see tables below).

### 2. Install & Run

```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Production build check for frontend:

```bash
cd client && npm run lint && npm run build
```

## Environment Variables

### Server (`server/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `PORT` | `5000` | Render overrides this automatically in production |
| `MONGODB_URI` | `mongodb://localhost:27017` | No trailing slash or DB name; `product-viewer` is passed via Mongoose `dbName` (Atlas `?retryWrites=true&w=majority` is supported safely) |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins (trailing slashes are trimmed) |
| `BASE_URL` | `http://localhost:5000` | Public backend origin used to build returned `modelUrl` values (e.g., `https://your-api.onrender.com`) |

### Client (`client/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `VITE_BACKEND_URL` | `http://localhost:5000` | Backend base URL without trailing slash |

## API Endpoints

All JSON responses follow the `ApiResponse` (`{ statusCode, data, message, success: true }`) or `ApiError` (`{ success: false, statusCode, message, errors }`) envelope.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server health check (`200`) |
| `POST` | `/api/models/upload` | `multipart/form-data` with field `model` (`.glb`/`.gltf`, max 25 MB) → `201 { modelUrl, filename, originalName, size }` (`400` invalid type/missing, `413` > 25 MB) |
| `GET` | `/uploads/:filename` | Static model serving with `model/gltf-binary` (`.glb`), `model/gltf+json` (`.gltf`), CORS, and `nosniff` headers |
| `POST` | `/api/settings` | Validate and save viewer configuration (`name`, `modelName`, `modelUrl`, `backgroundColor` `#RRGGBB`, `wireframeMode`, optional `materialOptions`, `environmentMode`, `hotspots`) → `201` |
| `GET` | `/api/settings` | List all saved configurations sorted by `createdAt` descending → `200` |
| `DELETE` | `/api/settings/:id` | Delete configuration by 24-hex ObjectId (`400` invalid ID, `404` not found) → `200` |

## Deployment Notes

- **Render Free Tier:** First request after idle may take **30–50s** to wake up; the client uses a 65s timeout and surfaces a friendly wake-up hint.
- **Ephemeral Uploads:** Local Multer uploads in `server/public/uploads/` reset when Render restarts/redeploys. For permanent production asset hosting, swap the storage adapter to S3, Cloudflare R2, or Cloudinary (detailed in [TECH_DOC.md](./docs/tech-doc/TECH_DOC.md)).
- Full Atlas + Render + Vercel instructions are documented in [docs/tech-doc/TECH_DOC.md](./docs/tech-doc/TECH_DOC.md).

## Screenshots

Add screenshots to [`docs/screenshots/`](./docs/screenshots/) after deployment.
