# Sprint 4 Reference Synchronization & Architecture Comparison

**Reference Project:** `39A_Web_Bibek` (CampusHub)  
**Target Project:** `39A_Web_Bibek_Bizora` (Bizora)  
**Baseline Branch:** `main` (`ee3b949`)  
**Target Branch:** `sprint-4`

---

## 1. New Files Identified in `39A_Web_Bibek`

### Backend
- `backend/src/config/seedAdmin.js` — Startup seeding helper for an elevated admin account using environment variables.
- `backend/src/models/studentModel.js` — Full PostgreSQL CRUD model (`createStudentsTable`, unique index, `seedStudents`, `findAll` with search/filter, `findById`, `create`, `update`, `remove`).
- `backend/src/controllers/studentController.js` — CRUD controller with `parseId` validation and query filtering.
- `backend/src/routes/studentRoute.js` — RESTful CRUD routes.

### Frontend
- `frontend/src/api/student.js` — Domain CRUD API client with URL-encoded query parameters.
- `frontend/src/hooks/useDebounce.js` — Debounce hook (300 ms) for search inputs.
- `frontend/src/components/students/StudentCard.jsx` — Card with inline two-step delete confirmation and `canManage` role gating.
- `frontend/src/components/students/StudentForm.jsx` — Reusable create/update form prepopulated from `initial`, with client validation and loading/error handling.
- `frontend/src/pages/Students.jsx` — Full CRUD management page with search, create/edit toggle, empty/loading states, and status banners.
- `frontend/src/pages/AdminUsers.jsx` — Role-restricted management page.
- `frontend/src/pages/Forbidden.jsx` — 403 Access Denied view.
- `frontend/src/routes/RoleRoute.jsx` — Route-level RBAC guard rendering `<Forbidden />` when a user lacks required roles.

---

## 2. Modified Files & Patterns in `39A_Web_Bibek`

- `backend/src/middleware/authMiddleware.js`:
  - `protect` upgraded to `async`, verifying the user still exists in PostgreSQL (`findById(decoded.id)`) and attaching both `req.user` and `req.userId`.
  - Added `authorize(...roles)` middleware to enforce role-based permissions (`403 Forbidden`).
  - *(Improvement applied in Bizora: unlike the reference `studentRoute.js` which passed `authorize` without invoking it, Bizora invokes `authorize(...roles)` explicitly per route.)*
- `backend/src/controllers/authController.js`:
  - `me` returns `req.user` directly from `protect` without a duplicate database query.
- `backend/src/models/userModel.js`:
  - Added user listing (`findAllUsers`) and role management helpers.
- `frontend/src/components/ui/Button.jsx`:
  - Added `danger` variant (`bg-red-600 text-white hover:bg-red-700`) for destructive confirmations.
- `frontend/src/context/AuthProvider.jsx`:
  - Exposes role-derived permission booleans alongside `user`, `loading`, `login`, `register`, and `logout`.
- `frontend/src/components/layout/Navbar.jsx` & `frontend/src/App.jsx`:
  - Added CRUD and role-restricted navigation links and route wrappers (`RoleRoute`).

---

## 3. Reusable Improvements Applied to Bizora

1. **DB-backed `protect` + `authorize(...roles)` RBAC middleware** adapted to Bizora's existing roles (`owner`, `accountant`, `staff`) defined in `userModel.js` and `Terms.jsx`.
2. **Complete PostgreSQL-backed CRUD architecture** adapted to Bizora's core **Products / Inventory** domain (`products` table scoped by `business_id`), featuring search, category filtering, prepopulated edit forms, inline delete confirmation, and strict input validation.
3. **Owner-only Team & Roles Management (`/team` & `/api/team`)** replacing the reference placeholder `AdminUsers.jsx` so business owners can invite/create `accountant` and `staff` members and manage role assignments.
4. **Frontend RBAC Guards & UX** (`RoleRoute.jsx`, `Forbidden.jsx`, `useDebounce.js`, `Button` `danger` variant, role permission flags in `AuthProvider.jsx`).
5. **Remaining Bizora Workspace Pages** (`/products`, `/team`, `/business`, `/reports`) and strengthened login/registration validation.

---

## 4. Non-Applicable Reference Items Excluded

- CampusHub branding, `students` entity/mock data (`studentData.js`), and CampusHub roles (`admin`, `teacher`, `student`).
- Scratch text files present in the reference (`stdController.txt`, `login.txt`, `register.txt`).
- Teal color palette (`#0d9488`); Bizora retains its established blue brand palette (`#2563eb`).
