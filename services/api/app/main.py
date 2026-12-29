"""
FastAPI application instance for the Brasaland Incident Analysis API.

Registers routers, middleware (CORS), and lifespan handlers.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan — startup/shutdown logic goes here."""
    # Startup: nothing to initialise yet
    yield
    # Shutdown: nothing to clean up yet


app = FastAPI(
    title="Brasaland Incident Analysis API",
    description=(
        "Validate and analyze operational incident CSV files from Brasaland's "
        "after-sales support department. Returns structured metrics including "
        "valid/invalid record counts, category breakdowns, status breakdowns, "
        "and satisfaction index for closed cases."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ────────────────────────────────────────────────────────────────────
# Allow the backoffice frontend (Next.js dev server and production build)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # Next.js dev
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ─────────────────────────────────────────────────────────────────
app.include_router(router, prefix="/api/incidents")
