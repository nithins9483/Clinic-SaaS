<div align="center">

# 🏥 ClinicOS

### Full-Stack Clinic Management SaaS Platform

**Multi-tenant · Role-based · Production-ready**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38BDF8?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=flat-square)](https://www.sqlalchemy.org)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

<br/>

> A complete SaaS solution for clinics, dental centers, skin clinics, physiotherapy centers, Ayurveda practices, and multi-specialty hospitals — built for the India market, designed to scale globally.

<br/>

[Features](#-features) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [API Docs](#-api-reference) · [Database Schema](#-database-schema) · [Deployment](#-deployment) · [Contributing](#-contributing)

</div>

---

## ✨ Features

| Module | Capabilities |
|---|---|
| 🔐 **Auth & Multi-tenancy** | JWT authentication, clinic-level data isolation, role-based access control |
| 📅 **Appointments** | Token queue, calendar view, status workflow (booked → checked-in → completed) |
| 🧑‍⚕️ **Patient CRM** | Full patient profiles, visit history, document uploads, search |
| 📋 **EMR** | Medical records, vitals, diagnosis, prescriptions per appointment |
| 💳 **Billing & Invoicing** | GST-ready invoices, multi-payment modes (cash/UPI/card), daily collection summary |
| 📊 **Reports & Analytics** | Revenue breakdown, appointment analytics, patient stats, outstanding dues |
| 👨‍💼 **Staff Management** | Staff profiles, daily attendance, leave requests & approvals |
| 🏢 **Multi-Branch** | One clinic owner, multiple branches, centralized reporting |
| 🔔 **Subscription Plans** | Trial → Basic → Pro → Multi-Branch tiers with feature gating |
| ⚙️ **Settings** | Clinic profile management, role permission matrix |

---

## 🛠 Tech Stack

### Backend
| Technology | Version | Purpose |
|---|---|---|
| [FastAPI](https://fastapi.tiangolo.com) | 0.111 | REST API framework |
| [SQLAlchemy](https://www.sqlalchemy.org) | 2.0 | ORM (SQLite dev / PostgreSQL prod) |
| [Pydantic v2](https://docs.pydantic.dev) | 2.7 | Data validation & serialization |
| [python-jose](https://github.com/mpdavis/python-jose) | 3.3 | JWT token handling |
| [passlib + bcrypt](https://passlib.readthedocs.io) | 1.7 | Password hashing |
| [Uvicorn](https://www.uvicorn.org) | 0.30 | ASGI server |
| [ReportLab](https://www.reportlab.com) | 4.2 | PDF invoice generation |

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| [React](https://react.dev) | 18.3 | UI library |
| [TypeScript](https://www.typescriptlang.org) | 5.4 | Type safety |
| [Vite](https://vitejs.dev) | 5.2 | Build tool & dev server |
| [Tailwind CSS](https://tailwindcss.com) | 3.4 | Utility-first styling |
| [React Router v6](https://reactrouter.com) | 6.23 | Client-side routing |
| [Axios](https://axios-http.com) | 1.7 | HTTP client with auth interceptor |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Git

### 1 — Clone the repository

```bash
git clone https://github.com/nithins9483/clinic-saas.git
cd clinic-saas
```

### 2 — Backend setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # macOS / Linux
venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment config and set your secret key
cp .env.example .env

# Start the API server (auto-seeds demo data on first run)
uvicorn app.main:app --reload --port 8000
```

| | URL |
|---|---|
| **API Base** | http://localhost:8000 |
| **Swagger UI** | http://localhost:8000/docs |
| **ReDoc** | http://localhost:8000/redoc |

> The SQLite database (`clinic_saas.db`) is created automatically with a full demo clinic on first startup.

### 3 — Frontend setup

```bash
# In a new terminal from the project root
cd frontend

npm install
npm run dev
```

Frontend: **http://localhost:5173**

### 4 — Login with demo accounts

| Role | Email | Password |
|---|---|---|
| **Clinic Owner** | owner@medicare.clinic | `demo1234` |
| **Receptionist** | receptionist@medicare.clinic | `demo1234` |
| **Accountant** | accounts@medicare.clinic | `demo1234` |
| **Doctor** | vikram@medicare.clinic | `demo1234` |

---

## 🐳 Docker (Optional)

Run the full stack with a single command:

```bash
cd docker
docker-compose up --build
```

Services will be available at the same URLs as the manual setup above.

---

## 📁 Project Structure

```
clinic-saas/
├── backend/
│   ├── app/
│   │   ├── api/                  # Route handlers
│   │   │   ├── auth.py           # Register clinic, login, /me
│   │   │   ├── dashboard.py      # Live KPIs, today's queue, revenue chart
│   │   │   ├── appointments.py   # Calendar, CRUD, status, token queue
│   │   │   ├── patients.py       # CRM, search, visit history
│   │   │   ├── doctors.py        # Doctor profiles & schedules
│   │   │   ├── emr.py            # Medical records, prescriptions, vitals
│   │   │   ├── billing.py        # Invoices, payments, daily summary
│   │   │   ├── reports.py        # Revenue, appointments, patients, outstanding
│   │   │   └── staff.py          # Staff, attendance, leave requests
│   │   ├── core/
│   │   │   └── security.py       # JWT, bcrypt, role permissions
│   │   ├── db/
│   │   │   └── database.py       # SQLAlchemy engine + session factory
│   │   ├── models/
│   │   │   └── models.py         # 17 ORM models
│   │   ├── services/
│   │   │   └── seed.py           # Demo clinic data seeder
│   │   └── main.py               # FastAPI app, CORS, startup
│   ├── .env.example
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts         # Axios instance + JWT interceptor
│   │   ├── context/
│   │   │   └── AuthContext.tsx   # Global user + clinic state
│   │   ├── components/
│   │   │   ├── ui/               # Reusable: Spinner, Badge, Modal, BarChart…
│   │   │   └── layout/           # Sidebar, AppLayout, ProtectedRoute
│   │   ├── pages/
│   │   │   ├── auth/             # Login + Register Clinic
│   │   │   ├── dashboard/        # Stats cards, queue, revenue chart
│   │   │   ├── appointments/     # Appointment table, filters, new modal
│   │   │   ├── patients/         # CRM table, add/edit modal
│   │   │   ├── doctors/          # Doctor cards + add modal
│   │   │   ├── billing/          # Invoice list, create invoice, payments
│   │   │   ├── reports/          # Revenue, appointments, patients, outstanding
│   │   │   ├── staff/            # Staff list, attendance, leave requests
│   │   │   ├── settings/         # Clinic profile + permission matrix
│   │   │   └── subscription/     # Plan comparison + feature matrix
│   │   ├── App.tsx               # Route definitions
│   │   └── index.css             # Tailwind + custom design tokens
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
│
└── docker/
    └── docker-compose.yml
```

---

## 🗄 Database Schema

| Model | Description |
|---|---|
| `Clinic` | Top-level tenant — all data is clinic-scoped |
| `Branch` | Multiple branches per clinic |
| `User` | All staff: owner, doctor, receptionist, nurse, accountant |
| `Doctor` | Doctor profile linked to a User |
| `DoctorSchedule` | Day-wise slot availability |
| `Patient` | Full CRM record |
| `PatientDocument` | Lab reports, X-rays, uploaded files |
| `Appointment` | Booking with token queue position |
| `MedicalRecord` | EMR: symptoms, diagnosis, vitals |
| `Prescription` | Medicines attached to a MedicalRecord |
| `Invoice` | GST-ready invoice with line items |
| `InvoiceItem` | Individual service/product per invoice |
| `Payment` | Payment record (cash / UPI / card / bank transfer) |
| `StaffAttendance` | Daily check-in / check-out |
| `LeaveRequest` | Leave submissions & approvals |
| `AuditLog` | Per-user action audit trail |
| `SubscriptionOrder` | Clinic subscription history |

---

## 📡 API Reference

All endpoints are prefixed with `/api`. Full interactive docs at `/docs`.

<details>
<summary><strong>Auth</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register-clinic` | Register a new clinic + owner account |
| `POST` | `/api/auth/login` | Login → returns JWT token |
| `GET` | `/api/auth/me` | Get the authenticated user's profile |

</details>

<details>
<summary><strong>Dashboard</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard/stats` | Live KPIs: patients, revenue, queue length |

</details>

<details>
<summary><strong>Appointments</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/appointments/today` | Today's token queue |
| `GET` | `/api/appointments/calendar` | Month calendar view |
| `GET` | `/api/appointments/` | Filtered appointment list |
| `POST` | `/api/appointments/` | Book a new appointment |
| `PATCH` | `/api/appointments/{id}/status` | Update status (check-in, complete, cancel) |

</details>

<details>
<summary><strong>Patients</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/patients/?q=` | Search patients by name / phone |
| `POST` | `/api/patients/` | Register a new patient |
| `GET` | `/api/patients/{id}/history` | Full visit history |

</details>

<details>
<summary><strong>EMR</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/emr/` | Create or update a medical record |
| `GET` | `/api/emr/appointment/{id}` | Fetch EMR for a specific appointment |
| `GET` | `/api/emr/patient/{id}` | All records for a patient |

</details>

<details>
<summary><strong>Billing</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/billing/` | List invoices |
| `POST` | `/api/billing/` | Create a new invoice |
| `POST` | `/api/billing/{id}/payment` | Record a payment |
| `GET` | `/api/billing/summary/daily` | Today's collection summary |

</details>

<details>
<summary><strong>Reports</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reports/revenue` | Revenue breakdown by period |
| `GET` | `/api/reports/appointments` | Appointment analytics |
| `GET` | `/api/reports/patients` | New vs returning patient stats |
| `GET` | `/api/reports/outstanding` | Pending payment dues |

</details>

<details>
<summary><strong>Staff</strong></summary>

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/staff/` | List all staff |
| `POST` | `/api/staff/` | Add a staff member |
| `GET` | `/api/staff/attendance` | Daily attendance log |
| `POST` | `/api/staff/attendance` | Mark attendance |
| `POST` | `/api/staff/leave-request` | Submit a leave request |

</details>

---

## 👥 Role Permissions

| Role | Access |
|---|---|
| **Super Admin** | Full access across all clinics |
| **Clinic Owner** | Full access within their clinic |
| **Doctor** | Own appointments, patient EMR, prescriptions |
| **Receptionist** | Appointments, patient management, basic billing |
| **Accountant** | Full billing, all financial reports |
| **Nurse** | Read appointments, record vitals |

---

## 💰 Subscription Plans

| Plan | Price | Doctors | Highlights |
|---|---|---|---|
| **Trial** | Free · 14 days | 1 | Basic appointments, up to 50 patients |
| **Basic** | ₹999 / month | 3 | EMR, billing, WhatsApp reminders |
| **Pro** | ₹2,499 / month | 10 | Everything + staff module, advanced reports |
| **Multi-Branch** | ₹4,999 / month | Unlimited | Multi-branch, API access, SLA support |

---

## 🚢 Deployment

### PostgreSQL (Production)

1. Provision a PostgreSQL instance (Railway, Supabase, AWS RDS, etc.)
2. Update your `.env`:
   ```
   DATABASE_URL=postgresql://user:password@host:5432/clinicos
   SECRET_KEY=<strong-random-secret>
   ENVIRONMENT=production
   ```
3. Run migrations / let SQLAlchemy auto-create tables on startup.

### Backend (e.g., Railway / Render)

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

### Frontend (e.g., Vercel / Netlify)

```bash
npm run build
# Deploy the generated `dist/` folder
```

> **Security checklist before going live:**
> - [ ] Replace `SECRET_KEY` with a cryptographically strong value
> - [ ] Restrict `ALLOWED_ORIGINS` to your production domain
> - [ ] Enable HTTPS
> - [ ] Switch to PostgreSQL
> - [ ] Set `DEBUG=false`

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">
  Built with ❤️ by <a href="https://github.com/nithins9483">nithins9483</a>
</div>
