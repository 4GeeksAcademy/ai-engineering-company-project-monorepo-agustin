"""
API routes for incident analysis.

Endpoints:
  POST /api/incidents/analyze   — Upload a CSV and get the analysis as JSON
  GET  /api/incidents/results/export — Download the last analysis as CSV
"""

import csv
import io
import os
import tempfile
from typing import Optional

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import PlainTextResponse

from app.api.schemas import (
    AnalysisResponse,
    CategoryBreakdownItem,
    ErrorResponse,
    SatisfactionData,
    StatusBreakdownItem,
)
from app.services.analyzer import (
    REQUIRED_FIELDS,
    AnalysisResult,
    analyze_csv_file_obj,
    export_to_csv_string,
)

router = APIRouter()

# In-memory store for the last analysis result (so GET /export can serve it)
_last_result: Optional[AnalysisResult] = None


def _build_response(result: AnalysisResult) -> AnalysisResponse:
    """Convert an AnalysisResult into the Pydantic response model."""

    # ── Invalid breakdown ───────────────────────────────────────────────
    # Aggregate related rule codes under the same display label
    rule_map: dict[str, list[str]] = {
        "Missing location_id": ["missing_location_id", "invalid_location_id"],
        "Invalid or missing category": ["missing_category", "invalid_category"],
        "Empty description": ["empty_description", "short_description"],
        "Missing reporter_id": ["missing_reporter_id"],
        "Invalid status": ["invalid_status"],
        "Closed case, no score": ["closed_no_score"],
        "Satisfaction score out of range": ["score_out_of_range", "score_invalid"],
    }
    invalid_breakdown: dict[str, int] = {}
    for label, codes in rule_map.items():
        total = sum(result.invalid_rule_counter.get(code, 0) for code in codes)
        if total > 0:
            invalid_breakdown[label] = total

    # ── Category breakdown ──────────────────────────────────────────────
    category_breakdown: dict[str, CategoryBreakdownItem] = {}
    cats_sorted = sorted(result.category_counter.items(), key=lambda x: -x[1])
    for cat, count in cats_sorted:
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0.0
        )
        category_breakdown[cat] = CategoryBreakdownItem(count=count, percentage=pct)

    # ── Status breakdown ────────────────────────────────────────────────
    status_breakdown: dict[str, StatusBreakdownItem] = {}
    for st in ["OPEN", "CLOSED", "DISCARDED"]:
        count = result.status_counter.get(st, 0)
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0.0
        )
        status_breakdown[st] = StatusBreakdownItem(count=count, percentage=pct)

    # ── Satisfaction ────────────────────────────────────────────────────
    distribution: dict[str, int] = {
        str(s): result.score_distribution.get(s, 0) for s in range(1, 6)
    }
    satisfaction = SatisfactionData(
        scored_cases=f"{result.valid_closed_scored} of {result.valid_closed_total}",
        average_score=result.avg_satisfaction,
        distribution=distribution,
    )

    return AnalysisResponse(
        filename=result.filename,
        total_records=result.total_records,
        valid_records=result.valid_records,
        invalid_records=result.invalid_records,
        invalid_breakdown=invalid_breakdown,
        category_breakdown=category_breakdown,
        status_breakdown=status_breakdown,
        satisfaction=satisfaction,
    )


# ── POST /api/incidents/analyze ──────────────────────────────────────────────


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Bad request — invalid file"},
        422: {
            "model": ErrorResponse,
            "description": "Unprocessable — missing columns",
        },
    },
    summary="Analyze an incident CSV file",
    description=(
        "Upload a CSV file of operational incidents. The endpoint runs the "
        "same validation and analysis logic as the CLI script and returns "
        "a structured JSON summary with all computed metrics."
    ),
)
async def analyze_incidents(file: UploadFile = File(...)) -> AnalysisResponse:
    """Receive a CSV file and return the incident analysis as JSON."""
    global _last_result

    # ── Validate file ───────────────────────────────────────────────────
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="File must be a CSV with a .csv extension",
        )

    content = await file.read()
    if not content or len(content.strip()) == 0:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )

    # ── Decode & analyse ────────────────────────────────────────────────
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="File must be UTF-8 encoded",
        )

    csv_io = io.StringIO(text)

    try:
        result = analyze_csv_file_obj(csv_io, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # Store for later export
    _last_result = result

    return _build_response(result)


# ── GET /api/incidents/results/export ────────────────────────────────────────


@router.get(
    "/results/export",
    response_class=PlainTextResponse,
    responses={
        404: {"model": ErrorResponse, "description": "No analysis results available"},
    },
    summary="Export last analysis as CSV",
    description=(
        "Download the results of the most recent analysis as a CSV file "
        "with columns: metric, value, percentage."
    ),
)
async def export_results() -> PlainTextResponse:
    """Return the last analysis result as a downloadable CSV."""
    if _last_result is None:
        raise HTTPException(
            status_code=404,
            detail="No analysis results available. Run a POST /analyze first.",
        )

    csv_content = export_to_csv_string(_last_result)

    return PlainTextResponse(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="incident-analysis-results.csv"'
        },
    )
