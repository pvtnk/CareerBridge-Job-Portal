# CareerBridge — Full-Stack Job Portal

**CareerBridge** is a full-stack Job Portal web application built with **React.js (Vite)**, **Python Flask**, **MySQL**, **JWT Authentication**, **Axios**, and **Bootstrap 5 + CSS**. It supports separate workflows and dashboards for **Job Seekers (Candidates)** and **Employers / Recruiters**.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js 18, Vite, React Router v6, Axios, Bootstrap 5, Bootstrap Icons, Custom CSS |
| **Backend** | Python 3.12, Flask 3, Flask-SQLAlchemy, Flask-Migrate (Alembic), Flask-JWT-Extended, Flask-CORS |
| **Database** | MySQL (via PyMySQL) |
| **Security** | `bcrypt` password hashing, JWT bearer auth + token blocklist on logout, role-based access control, magic-byte resume validation |
| **Testing** | Pytest |

---

## Major Features

### Job Seeker (Candidate)
- Dedicated candidate registration, login, logout (with server-side JWT revocation), and profile management.
- Profile completeness indicator, skills management, and secure resume upload (`PDF`, `DOC`, `DOCX` up to 5 MB).
- Public job browsing and multi-criteria search/filtering by keyword, skills, location, salary range, and employment type with pagination and sorting.
- One-click job application with cover letter, duplicate application prevention, and real-time application status tracking (`Applied`, `Under Review`, `Shortlisted`, `Interview`, `Hired`, `Rejected`).

### Employer / Recruiter
- Dedicated recruiter registration, login, logout, and company profile management (industry, headquarters, size, website, description).
- Full job posting CRUD (create, edit, open/close, delete) with ownership enforcement.
- Recruiter dashboard with hiring KPIs, pipeline status breakdown, and recent applicant activity.
- Per-job applicant review with status filtering, recruiter notes, and authorized resume downloads.

---

## Project Structure

```text
JobPortal/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── middleware/
│   │   └── auth.py
│   ├── models/
│   │   ├── user.py
│   │   ├── company.py
│   │   ├── job.py
│   │   └── application.py
│   ├── routes/
│   │   ├── auth.py
│   │   ├── jobs.py
│   │   ├── candidates.py
│   │   └── recruiters.py
│   ├── uploads/
│   │   └── resumes/
│   └── tests/
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        ├── routes/
        ├── styles/
        └── utils/
```

---

## Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and **npm**
- **MySQL Server** 8.0+ (or MariaDB 10.4+)

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd JobPortal
```

### 2. Database Setup (MySQL)

Create the MySQL database before running migrations:

```sql
CREATE DATABASE job_portal_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Backend Setup (Flask)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` with your local MySQL credentials and strong secret keys:

```env
FLASK_APP=app.py
FLASK_ENV=development
SECRET_KEY=<replace-with-32-plus-char-secret>
JWT_SECRET_KEY=<replace-with-32-plus-char-jwt-secret>
DATABASE_URL=mysql+pymysql://<mysql_user>:<mysql_password>@localhost:3306/job_portal_db
UPLOAD_FOLDER=uploads/resumes
MAX_CONTENT_LENGTH=5242880
CORS_ORIGINS=http://localhost:5173
```

Initialize and apply database migrations:

```powershell
flask db init
flask db migrate -m "Initial schema"
flask db upgrade
```

Start the Flask backend server:

```powershell
python app.py
```

The backend API runs at `http://localhost:5000` (health check: `GET /api/health`).

### 4. Frontend Setup (React + Vite)

Open a new terminal in `frontend/`:

```powershell
cd frontend
npm install
copy .env.example .env
```

Verify `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the Vite development server:

```powershell
npm run dev
```

The frontend runs at `http://localhost:5173`.

---

## Running Tests & Production Build

### Backend Tests (Pytest)

```powershell
cd backend
.\venv\Scripts\Activate.ps1
pytest tests -v
```

### Frontend Production Build

```powershell
cd frontend
npm run build
```
