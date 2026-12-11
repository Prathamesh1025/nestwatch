# Nestwatch – Family Childcare & Babysitting Platform

React (Vite) frontend + Django REST Framework backend + SQLite/PostgreSQL, JWT auth.

## Key Capabilities
- **Marketplace & Discovery**: Filter sitters by keyword, city, hourly budget, age group specialty, minimum rating, experience, verified status, and saved favorites with multiple sort modes.
- **Conflict-Free Booking Studio**: Real-time cost breakdown, live booked-slot conflict checks per date, one-click auto-fill from saved Child Profiles, and server-side overlap prevention.
- **SaaS Operations Dashboard**: Role-tailored KPIs, interactive 6-month trend and status breakdown charts, table/card toggle, CSV export, confirmation modals with optional reasons, and a slide-over booking drawer with in-app parent–sitter messaging and printable summaries.
- **Parent & Sitter Workspaces**: Saved sitters shortlist, Family & Children Profiles (allergies & routines), Sitter Studio with profile completeness meter & weekly availability schedule editor, and Account & Security settings.

## Docker (Full Stack: PostgreSQL + Django/Gunicorn + React/Nginx)
```bash
docker compose up --build -d
```
- **Web App:** `http://localhost` (Nginx proxies `/api/` and `/admin/` to the Django backend)
- **Backend API:** `http://localhost:8000/api/`

## Backend (Local)
```bash
cd backend
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                 # set DB_ENGINE=sqlite3 or configure PostgreSQL
python manage.py makemigrations core
python manage.py migrate
python seed.py
python manage.py runserver                           # http://localhost:8000
```

## Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev                                          # http://localhost:5173
```

## Demo Accounts (Seeded)
- **Parent**: `rohan_parent` / `password123`
- **Sitter**: `ananya` / `password123` (also `priya`, `kavya`, `mehak`, `divya`)
- **Admin**: `admin` / `admin123`

## API Endpoints
| Method | URL | Who |
|---|---|---|
| POST | /api/auth/register/ | anyone |
| POST | /api/auth/login/ | anyone (returns access + refresh) |
| POST | /api/auth/refresh/ | anyone |
| GET/PATCH | /api/auth/me/ | logged in |
| POST | /api/auth/change-password/ | logged in |
| GET | /api/stats/ | anyone |
| GET | /api/sitters/?q=&city=&max_rate=&min_rating=&min_exp=&age_group=&verified=&sort= | anyone |
| GET | /api/sitters/{id}/ , /reviews/ , /booked-slots/?date= | anyone |
| POST | /api/sitters/{id}/toggle-favorite/ | parent |
| GET/PATCH | /api/sitters/me/ | sitter |
| GET | /api/favorites/ | parent |
| GET/POST/PATCH/DELETE | /api/children/ | parent |
| GET/POST | /api/bookings/ | parent creates; both list their own |
| POST | /api/bookings/{id}/set-status/ | sitter: accepted/declined/completed, parent: cancelled |
| POST | /api/bookings/{id}/review/ | parent, after completed |
| GET/POST | /api/bookings/{id}/messages/ | booking parent or sitter |
| GET | /api/dashboard/analytics/ | logged in |
