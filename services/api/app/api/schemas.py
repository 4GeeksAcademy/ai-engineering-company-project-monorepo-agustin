"""
Pydantic schemas for the Incident Analysis API.

These models define the request/response contracts for the
POST /api/incidents/analyze and GET /api/incidents/results/export endpoints.
"""

from pydantic import BaseModel


class CategoryBreakdownItem(BaseModel):
    """Count and percentage for a single category."""

    count: int
    percentage: float


class StatusBreakdownItem(BaseModel):
    """Count and percentage for a single status."""

    count: int
    percentage: float


class SatisfactionData(BaseModel):
    """Satisfaction index data for closed cases."""

    scored_cases: str  # e.g. "50 of 50"
    average_score: float | None
    distribution: dict[str, int]  # {"1": 4, "2": 6, ...}


class AnalysisResponse(BaseModel):
    """Full response returned by POST /api/incidents/analyze."""

    filename: str
    total_records: int
    valid_records: int
    invalid_records: int
    invalid_breakdown: dict[str, int]
    category_breakdown: dict[str, CategoryBreakdownItem]
    status_breakdown: dict[str, StatusBreakdownItem]
    satisfaction: SatisfactionData


class ErrorResponse(BaseModel):
    """Standard error response."""

    detail: str
