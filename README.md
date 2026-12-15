# Bizora — All-in-One Business Management Platform

Full-stack web application (`39A_Web_Bibek_Bizora`) built with **Express 5 + PostgreSQL** on the backend and **React 19 + Vite + Tailwind CSS v4** on the frontend.

---

## Folder Structure

```text
├── backend/
│   ├── server.js
│   └── src/
│       ├── config/        # db.js, initDb.js, seedProducts.js
│       ├── controllers/   # authController.js, businessController.js, productController.js, teamController.js
│       ├── middleware/    # authMiddleware.js (protect & authorize), errorHandler.js, logger.js, notFound.js
│       ├── models/        # businessModel.js, userModel.js, productModel.js
│       ├── routes/        # authRoutes.js, businessRoutes.js, productRoutes.js, teamRoutes.js
│       ├── scripts/       # resetDb.js, showUsers.js, verifySprint4.js
│       └── utils/         # appError.js, token.js, validator.js
├── frontend/
│   └── src/
│       ├── api/           # client.js, auth.js, business.js, product.js, team.js
│       ├── components/    # auth/, landing/, layout/, products/, ui/
│       ├── context/       # AuthContext.js, AuthProvider.jsx
│       ├── hooks/         # useAuth.js, useDebounce.js
│       ├── pages/         # Home, Login, Register, Terms, Dashboard, Products, Team, BusinessProfile, Reports, Forbidden, NotFound
│       ├── routes/        # GuestRoute.jsx, ProtectedRoute.jsx, RoleRoute.jsx
│       └── utils/         # validators.js
└── docs/
    └── SPRINT4_REFERENCE_COMPARISON.md
```

---

## Setup & Running Locally

### 1. Backend
```bash
cd backend
cp .env.example .env   # configure DB_* and JWT_SECRET
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:8000/api
npm install
npm run dev
```

---

## API Endpoints & RBAC Matrix

### Roles (`users.role`)
- **`owner`**: Full access to Products CRUD (`Create`, `Read`, `Update`, `Delete`), Business Overview, and Team Management (`/api/team`).
- **`accountant`**: Can `Read`, `Create`, and `Update` Products; blocked (`403`) from deleting products or managing team accounts.
- **`staff`**: `Read`-only access to Products and Dashboard; blocked (`403`) from creating, updating, or deleting products and managing team accounts.

### Endpoints
- `GET /api/health` — Server health check
- `POST /api/auth/register` — Register business + owner account
- `POST /api/auth/login` — Authenticate & issue HTTP-only JWT cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Current authenticated user (`protect`)
- `GET /api/business/overview` — Business, branch, team count, and inventory summary (`protect`)
- `GET /api/products`, `GET /api/products/:id` — Read products (`owner`, `accountant`, `staff`)
- `POST /api/products`, `PUT /api/products/:id` — Create / update product (`owner`, `accountant`)
- `DELETE /api/products/:id` — Delete product (`owner`)
- `GET /api/team`, `POST /api/team`, `PATCH /api/team/:id/role` — Manage business team & roles (`owner`)

---

## Sprint 4 Verification

With the backend running on port `8000`:
```bash
cd backend
node src/scripts/verifySprint4.js
```

Frontend lint & production build:
```bash
cd frontend
npm run lint
npm run build
```
