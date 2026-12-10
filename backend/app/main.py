import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .db import Base, engine
from .routers import imports, issues, reports, tracking, views

app = FastAPI(title="ITSMOps Improvement Tracker", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["*"], allow_headers=["*"])

for r in (views.router, tracking.router, imports.router, issues.router, reports.router):
    app.include_router(r, prefix="/api/v1")


@app.on_event("startup")
def _create_tables() -> None:
    # SQLite dev/test convenience only. PostgreSQL schema comes from `alembic upgrade head`.
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
