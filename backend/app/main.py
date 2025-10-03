from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base, SessionLocal
from app.api import auth, dashboard, patients, appointments, doctors, billing, emr, reports, staff

# Import all models so SQLAlchemy creates tables
import app.models.models  # noqa

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ClinicOS API",
    description="Clinic Management SaaS Platform — Multi-tenant, role-based, production-ready",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers
for router in [auth.router, dashboard.router, patients.router,
               appointments.router, doctors.router, billing.router,
               emr.router, reports.router, staff.router]:
    app.include_router(router, prefix="/api")


@app.get("/")
def root():
    return {"app": "ClinicOS", "version": "1.0.0", "status": "running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        from app.services.seed import seed_demo_data
        seed_demo_data(db)
    except Exception as e:
        print(f"Seed warning: {e}")
    finally:
        db.close()
