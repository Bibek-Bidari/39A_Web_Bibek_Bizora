# Bizora - All-in-One Business Management Platform

Full-stack web application (`39A_Web_Bibek_Bizora`) built with **Express 5 + PostgreSQL** on the backend and **React 19 + Vite + Tailwind CSS v4** on the frontend.

---

## Folder Structure

```text
├── backend/
│   ├── server.js
│   ├── uploads/           # avatars/, products/, documents/ (gitignored runtime files)
│   └── src/
│       ├── config/        # config.js, db.js, initDb.js, seedProducts.js
│       ├── controllers/   # authController, businessController, invoiceController, productController, profileController, purchaseController, teamController
│       ├── middleware/    # authMiddleware.js, checkFileSignature.js, errorHandler.js, logger.js, notFound.js, upload.js
│       ├── models/        # businessModel, invoiceModel, productModel, purchaseModel, userModel
│       ├── routes/        # authRoutes, businessRoutes, invoiceRoutes, productRoutes, profileRoutes, purchaseRoutes, teamRoutes
│       ├── scripts/       # resetDb.js, showUsers.js
│       └── utils/         # appError.js, files.js, token.js, validator.js
├── frontend/
│   ├── public/gallery/    # bizora-1.jpg, bizora-2.jpg, bizora-3.jpg
│   └── src/
│       ├── api/           # client.js, auth.js, business.js, invoice.js, product.js, profile.js, purchase.js, team.js
│       ├── assets/        # hero-storefront.jpg, operations-desk.jpg, branch-store.jpg
│       ├── components/    # auth/, landing/, layout/, products/, profile/, purchases/, ui/
│       ├── context/       # AuthContext.js, AuthProvider.jsx
│       ├── hooks/         # useAuth.js, useDebounce.js
│       ├── pages/         # Home, Login, Register, ForgotPassword, Terms, Dashboard, SalesPOS, Invoices, InvoiceDetail, Purchases, Inventory, Products, Team, Profile, BusinessProfile, Reports, Forbidden, NotFound
│       ├── routes/        # GuestRoute.jsx, ProtectedRoute.jsx, RoleRoute.jsx
│       └── utils/         # urls.js, validators.js
├── postman/
│   ├── collections/       # Postman API collections
│   ├── environments/      # Bizora_Local.postman_environment.json
│   └── samples/           # sample-bill.pdf
└── docs/                  # Project documentation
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

### Roles (`users.role`) & Access Policies
- **`owner` (Admin)**: Full CRUD across Team, Products/Inventory, Invoices/POS, Purchases, and Business Overview. Profile picture is **optional** (can register without one and remove avatar via `DELETE /api/profile/avatar`).
- **`accountant`**: Full CRUD on Purchases and Products/Inventory (`POST/PUT/PATCH` stock), POS & Invoice payment updates, and own Held invoice deletion. Blocked (`403`) from deleting products or managing team accounts. Profile picture is **mandatory**.
- **`staff`**: Can create POS invoices, update payments on own invoices, delete own `Held` invoices, manage Purchases (`delete` limited to own `Unpaid` bills), and read Inventory. Blocked (`403`) from adjusting inventory stock or modifying products/team. Profile picture is **mandatory**.

### Endpoints
- `GET /api/health` - Server health check
- `POST /api/auth/register` - Register business + owner account (optional `avatar` upload)
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` - Session cookie auth
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` - Verification code password reset
- `GET /api/profile`, `PUT /api/profile`, `PATCH /api/profile/password` - Logged-in profile & password CRUD
- `PUT/POST /api/profile/avatar`, `DELETE /api/profile/avatar` - Upload/remove avatar (`DELETE` allowed for `owner` only)
- `GET /api/business/overview` - Business, branch, team count, inventory, invoice & purchase summaries (`protect`)
- `GET /api/products`, `GET /api/products/:id` - Read products (`owner`, `accountant`, `staff`)
- `POST /api/products`, `PUT /api/products/:id` - Create/update product with optional `image` (`owner`, `accountant`)
- `PATCH /api/products/:id/stock` - Adjust inventory stock & reorder level (`owner`, `accountant`)
- `DELETE /api/products/:id` - Delete product (`owner`)
- `GET /api/invoices`, `GET /api/invoices/:id`, `POST /api/invoices` - POS checkout & invoices (transactional stock deduction on `Completed`)
- `PATCH /api/invoices/:id/payment`, `POST /api/invoices/:id/modification-request`, `PATCH /api/invoices/:id/reprint`, `DELETE /api/invoices/:id`
- `GET /api/purchases`, `GET /api/purchases/:id`, `POST /api/purchases`, `PUT /api/purchases/:id`, `DELETE /api/purchases/:id` - Purchases CRUD with optional `billFile` (PDF/image)
- `GET /api/purchases/:id/bill`, `DELETE /api/purchases/:id/bill` - Authenticated supplier bill download & removal
- `GET /api/team`, `POST /api/team` (mandatory `avatar`), `PUT /api/team/:id`, `PATCH /api/team/:id/role`, `PATCH /api/team/:id/status`, `DELETE /api/team/:id` - Team CRUD (`owner`)

---

## Verification & Testing

Postman collections and local environment configuration are available under `postman/`:
- `postman/collections/`
- `postman/environments/Bizora_Local.postman_environment.json`

Frontend lint & production build:
```bash
cd frontend
npm run lint
npm run build
```
