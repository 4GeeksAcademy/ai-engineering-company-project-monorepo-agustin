#!/usr/bin/env python3
"""
Incident Analyzer — Brasaland (Phase 1)

CLI script that analyzes an incident CSV and prints a structured report.

Uses the shared analyzer module from services/api/ to avoid duplicating
validation and analysis logic.

Usage:
    python3 analyze.py <path-to-csv>
"""

import os
import sys
from collections import Counter

# Ensure the shared module is importable
_SHARED_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "services", "api")
)
if _SHARED_DIR not in sys.path:
    sys.path.insert(0, _SHARED_DIR)

from app.services.analyzer import (
    AnalysisResult,
    analyze_csv,
    export_to_csv,
)

SCORE_LABELS = {
    1: "Very dissatisfied",
    2: "Dissatisfied",
    3: "Neutral",
    4: "Satisfied",
    5: "Very satisfied",
}


# ---------------------------------------------------------------------------
# Formatting helpers
# ---------------------------------------------------------------------------


def _dotted_line(label: str, value, indent: int = 0) -> str:
    """Build a line like '  LABEL .......... value' with dot-fill alignment."""
    prefix = "  " * indent
    fill_width = 42 - len(prefix) - len(label)
    if fill_width < 1:
        fill_width = 1
    dots = " " + "." * fill_width + " "
    return f"{prefix}{label}{dots}{value}"


def _tree_line(label: str, value, is_last: bool = False, pct: str | None = None) -> str:
    """Build a tree line like '  ├─ LABEL .......... value (pct%)'."""
    branch = "└─" if is_last else "├─"
    base = f"  {branch} {label}"
    fill_width = 42 - len(base)
    if fill_width < 1:
        fill_width = 1
    dots = " " + "." * fill_width + " "
    line = f"{base}{dots}{value}"
    if pct is not None:
        line += f"  ({pct}%)"
    return line


# ---------------------------------------------------------------------------
# Report rendering
# ---------------------------------------------------------------------------


def render_report(result: AnalysisResult) -> str:
    """Return the full console report as a string matching the BRIEFING spec."""
    lines: list[str] = []
    sep = "=" * 60

    lines.append(sep)
    lines.append("  BRASALAND — INCIDENT REPORT ANALYSIS")
    lines.append(f"  Source file: {result.filename}")
    lines.append(sep)
    lines.append("")

    # ── TOTAL RECORDS IN FILE ──
    lines.append(_dotted_line("TOTAL RECORDS IN FILE", result.total_records))
    lines.append(_tree_line("Valid records", result.valid_records, is_last=False))
    lines.append(_tree_line("Invalid / incomplete", result.invalid_records, is_last=True))
    lines.append("")

    # ── INVALID RECORDS BREAKDOWN ──
    lines.append("INVALID RECORDS BREAKDOWN")
    rule_order = [
        ("missing_location_id", "Missing location_id"),
        ("invalid_location_id", "Invalid or missing location_id"),
        ("missing_category", "Invalid or missing category"),
        ("invalid_category", "Invalid or missing category"),
        ("empty_description", "Empty description"),
        ("short_description", "Empty description"),
        ("missing_reporter_id", "Missing reporter_id"),
        ("invalid_status", "Invalid status"),
        ("closed_no_score", "Closed case, no score"),
        ("score_out_of_range", "Satisfaction score out of range"),
        ("score_invalid", "Satisfaction score invalid"),
    ]
    aggregated: dict[str, int] = {}
    for rule_key, display_label in rule_order:
        count = result.invalid_rule_counter.get(rule_key, 0)
        if count > 0:
            aggregated[display_label] = aggregated.get(display_label, 0) + count

    seen = set()
    ordered_display = []
    for _, display_label in rule_order:
        if display_label in aggregated and display_label not in seen:
            ordered_display.append((display_label, aggregated[display_label]))
            seen.add(display_label)

    for i, (label, count) in enumerate(ordered_display):
        lines.append(_tree_line(label, count, is_last=(i == len(ordered_display) - 1)))
    lines.append("")

    # ── BREAKDOWN BY CATEGORY ──
    lines.append("BREAKDOWN BY CATEGORY (valid records)")
    cats_sorted = sorted(result.category_counter.items(), key=lambda x: -x[1])
    for i, (cat, count) in enumerate(cats_sorted):
        pct = round(count / result.valid_records * 100, 1)
        lines.append(_tree_line(cat, count, is_last=(i == len(cats_sorted) - 1), pct=f"{pct:.1f}"))
    lines.append("")

    # ── BREAKDOWN BY STATUS ──
    lines.append("BREAKDOWN BY STATUS (valid records)")
    status_order = ["OPEN", "CLOSED", "DISCARDED"]
    for i, st in enumerate(status_order):
        count = result.status_counter.get(st, 0)
        pct = round(count / result.valid_records * 100, 1)
        lines.append(_tree_line(st, count, is_last=(i == len(status_order) - 1), pct=f"{pct:.1f}"))
    lines.append("")

    # ── SATISFACTION INDEX ──
    lines.append("SATISFACTION INDEX (closed cases)")
    lines.append(_dotted_line("Scored cases", f"{result.valid_closed_scored} of {result.valid_closed_total}"))
    if result.avg_satisfaction is not None:
        lines.append(_dotted_line("Average score", f"{result.avg_satisfaction:.2f} / 5.00"))
    else:
        lines.append(_dotted_line("Average score", "N/A"))

    for score in range(1, 6):
        count = result.score_distribution.get(score, 0)
        lines.append(_tree_line(f"Score {score} ({SCORE_LABELS[score]})", count, is_last=(score == 5)))
    lines.append("")

    lines.append(sep)

    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python3 analyze.py <path-to-csv>", file=sys.stderr)
        sys.exit(1)

    csv_path = sys.argv[1]

    if not os.path.isfile(csv_path):
        print(f"ERROR: File not found: {csv_path}", file=sys.stderr)
        sys.exit(1)

    try:
        result = analyze_csv(csv_path)
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)

    report = render_report(result)
    print(report)

    answer = input("Export results to CSV? [y / n]: ")
    if answer.strip().lower() == "y":
        export_to_csv(result)
        print("  Results exported to results.csv")


if __name__ == "__main__":
    main()