"""
Shared analyzer service — reusable by both the CLI script and the FastAPI backend.

Exposes:
  - analyze_csv(file_path) -> AnalysisResult
  - validate_row(row) -> list[str]
  - export_to_csv(result, output_path)
  - Constants (VALID_LOCATIONS, VALID_CATEGORIES, VALID_STATUSES, REQUIRED_FIELDS)
"""

import csv
from collections import Counter
from dataclasses import dataclass, field
from typing import TextIO

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

VALID_LOCATIONS: set[str] = {f"COL-{i:02d}" for i in range(1, 11)} | {
    f"FLA-{i:02d}" for i in range(1, 5)
}

VALID_CATEGORIES: set[str] = {
    "CUSTOMER_COMPLAINT",
    "EQUIPMENT",
    "SUPPLY",
    "FOOD_QUALITY",
    "STAFF",
}

VALID_STATUSES: set[str] = {"OPEN", "CLOSED", "DISCARDED"}

REQUIRED_FIELDS: list[str] = [
    "incident_id",
    "date",
    "location_id",
    "category",
    "description",
    "status",
    "customer_id",
    "satisfaction_score",
    "reporter_id",
]

# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------


@dataclass
class AnalysisResult:
    """All computed metrics from an incident CSV analysis."""

    filename: str
    total_records: int = 0
    valid_records: int = 0
    invalid_records: int = 0
    invalid_rule_counter: Counter = field(default_factory=Counter)
    category_counter: Counter = field(default_factory=Counter)
    status_counter: Counter = field(default_factory=Counter)
    score_distribution: Counter = field(default_factory=Counter)
    valid_closed_total: int = 0
    valid_closed_scored: int = 0
    avg_satisfaction: float | None = None


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------


def validate_row(row: dict) -> list[str]:
    """Return a list of error codes for *row*. Empty list ⇒ valid."""
    errors: list[str] = []

    location_id = row.get("location_id", "").strip()
    if not location_id:
        errors.append("missing_location_id")
    elif location_id not in VALID_LOCATIONS:
        errors.append("invalid_location_id")

    category = row.get("category", "").strip()
    if not category:
        errors.append("missing_category")
    elif category not in VALID_CATEGORIES:
        errors.append("invalid_category")

    description = row.get("description", "").strip()
    if not description:
        errors.append("empty_description")
    elif len(description) < 5:
        errors.append("short_description")

    reporter_id = row.get("reporter_id", "").strip()
    if not reporter_id:
        errors.append("missing_reporter_id")

    status = row.get("status", "").strip()
    if status and status not in VALID_STATUSES:
        errors.append("invalid_status")

    satisfaction_raw = row.get("satisfaction_score", "").strip()
    if status == "CLOSED" and not satisfaction_raw:
        errors.append("closed_no_score")
    if satisfaction_raw:
        try:
            score = int(satisfaction_raw)
            if score < 1 or score > 5:
                errors.append("score_out_of_range")
        except ValueError:
            errors.append("score_invalid")

    return errors


# ---------------------------------------------------------------------------
# Analysis engine
# ---------------------------------------------------------------------------


def analyze_csv(file_path: str) -> AnalysisResult:
    """Read and analyze a CSV file, returning an AnalysisResult."""
    filename = file_path.rsplit("/", 1)[-1]

    with open(file_path, newline="", encoding="utf-8") as f:
        return _analyze_file(f, filename)


def analyze_csv_file_obj(file_obj: TextIO, filename: str) -> AnalysisResult:
    """Analyze a CSV from an already-open file object (e.g. uploaded file)."""
    return _analyze_file(file_obj, filename)


def _analyze_file(file_obj: TextIO, filename: str) -> AnalysisResult:
    """Internal: read CSV rows from *file_obj* and compute all metrics."""
    reader = csv.DictReader(file_obj)

    if reader.fieldnames is None or len(reader.fieldnames) == 0:
        raise ValueError("CSV file is empty or has no header")

    missing = [f for f in REQUIRED_FIELDS if f not in reader.fieldnames]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")

    result = AnalysisResult(filename=filename)

    for row in reader:
        errors = validate_row(row)
        result.total_records += 1

        if errors:
            result.invalid_records += 1
            for err in errors:
                result.invalid_rule_counter[err] += 1
        else:
            result.valid_records += 1

            cat = row.get("category", "").strip()
            if cat:
                result.category_counter[cat] += 1

            status = row.get("status", "").strip()
            if status:
                result.status_counter[status] += 1

            if status == "CLOSED":
                result.valid_closed_total += 1
                score_raw = row.get("satisfaction_score", "").strip()
                if score_raw:
                    try:
                        score = int(score_raw)
                        result.valid_closed_scored += 1
                        result.score_distribution[score] += 1
                    except ValueError:
                        pass

    # Compute average satisfaction
    if result.valid_closed_scored > 0:
        total_score_sum = sum(
            score * result.score_distribution[score] for score in range(1, 6)
        )
        result.avg_satisfaction = total_score_sum / result.valid_closed_scored

    return result


# ---------------------------------------------------------------------------
# CSV export
# ---------------------------------------------------------------------------


def export_to_csv(result: AnalysisResult, output_path: str = "results.csv") -> None:
    """Write analysis results to a CSV file (metric, value, percentage)."""
    rows: list[tuple[str, str, str]] = []

    rows.append(("total_records", str(result.total_records), ""))
    rows.append(("valid_records", str(result.valid_records), ""))
    rows.append(("invalid_records", str(result.invalid_records), ""))

    # Invalid breakdown
    for rule_key in [
        "missing_location_id",
        "invalid_location_id",
        "missing_category",
        "invalid_category",
        "empty_description",
        "short_description",
        "missing_reporter_id",
        "invalid_status",
        "closed_no_score",
        "score_out_of_range",
        "score_invalid",
    ]:
        count = result.invalid_rule_counter.get(rule_key, 0)
        if count > 0:
            rows.append((f"invalid_{rule_key}", str(count), ""))

    # Category breakdown
    cats_sorted = sorted(result.category_counter.items(), key=lambda x: -x[1])
    for cat, count in cats_sorted:
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0
        )
        rows.append((f"category_{cat}", str(count), f"{pct:.1f}"))

    # Status breakdown
    for st in ["OPEN", "CLOSED", "DISCARDED"]:
        count = result.status_counter.get(st, 0)
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0
        )
        rows.append((f"status_{st}", str(count), f"{pct:.1f}"))

    # Satisfaction
    rows.append(
        (
            "scored_cases",
            str(result.valid_closed_scored),
            f"{result.valid_closed_scored} of {result.valid_closed_total}",
        )
    )
    if result.avg_satisfaction is not None:
        rows.append(("average_score", f"{result.avg_satisfaction:.2f}", "/ 5.00"))
    for score in range(1, 6):
        count = result.score_distribution.get(score, 0)
        rows.append((f"score_{score}", str(count), ""))

    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["metric", "value", "percentage"])
        writer.writerows(rows)


# ---------------------------------------------------------------------------
# Generate CSV content as string (for API download)
# ---------------------------------------------------------------------------


def export_to_csv_string(result: AnalysisResult) -> str:
    """Return the results CSV as a string (for HTTP responses)."""
    lines = ["metric,value,percentage"]
    rows: list[str] = []

    def add_row(metric: str, value: str, percentage: str = "") -> None:
        rows.append(f"{metric},{value},{percentage}")

    add_row("total_records", str(result.total_records))
    add_row("valid_records", str(result.valid_records))
    add_row("invalid_records", str(result.invalid_records))

    for rule_key in [
        "missing_location_id",
        "invalid_location_id",
        "missing_category",
        "invalid_category",
        "empty_description",
        "short_description",
        "missing_reporter_id",
        "invalid_status",
        "closed_no_score",
        "score_out_of_range",
        "score_invalid",
    ]:
        count = result.invalid_rule_counter.get(rule_key, 0)
        if count > 0:
            add_row(f"invalid_{rule_key}", str(count))

    cats_sorted = sorted(result.category_counter.items(), key=lambda x: -x[1])
    for cat, count in cats_sorted:
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0
        )
        add_row(f"category_{cat}", str(count), f"{pct:.1f}")

    for st in ["OPEN", "CLOSED", "DISCARDED"]:
        count = result.status_counter.get(st, 0)
        pct = (
            round(count / result.valid_records * 100, 1)
            if result.valid_records
            else 0
        )
        add_row(f"status_{st}", str(count), f"{pct:.1f}")

    add_row(
        "scored_cases",
        str(result.valid_closed_scored),
        f"{result.valid_closed_scored} of {result.valid_closed_total}",
    )
    if result.avg_satisfaction is not None:
        add_row("average_score", f"{result.avg_satisfaction:.2f}", "/ 5.00")
    for score in range(1, 6):
        count = result.score_distribution.get(score, 0)
        add_row(f"score_{score}", str(count))

    lines.extend(rows)
    return "\n".join(lines) + "\n"
