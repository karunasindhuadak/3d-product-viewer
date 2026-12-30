# 3D Product Viewer

A full-stack MERN + Three.js 3D product viewer application.

> Project scaffold only (Step 1). Features will be implemented in subsequent steps.

## Project Structure

```text
3d-product-viewer/
├── client/          # Vite + React + Tailwind CSS v4 + Three.js frontend
├── server/          # Node.js + Express 5 + Mongoose 9 backend
└── docs/
    ├── screenshots/ # UI screenshots
    └── tech-doc/    # Technical documentation
```

## Environment Variables

### Server (`server/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017
CORS_ORIGIN=http://localhost:5173
BASE_URL=http://localhost:5000
```

### Client (`client/.env`)

```env
VITE_BACKEND_URL=http://localhost:5000
```

## Run Locally

```bash
# Install dependencies
cd server && npm install
cd ../client && npm install

# Start backend (from /server)
npm run dev

# Start frontend (from /client)
npm run dev
```

## Health Check

```text
GET http://localhost:5000/api/health
```
