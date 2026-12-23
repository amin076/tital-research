"""Offline checks on transcribed claims. No inference of units or approval."""
from fractions import Fraction as F
import re

SCALE = {"one": 1, "thousand": 10**3, "million": 10**6, "billion": 10**9}
SCOPE = ("subject", "metric", "unit", "cohort", "horizon")
PIN = ("source", "version", "location")


def label(text):
    if not isinstance(text, str) or not text or len(text) > 256 or text.strip() != text:
        raise ValueError("invalid label")
    return text


def decimal(text):
    if not isinstance(text, str) or not re.fullmatch(r"[+-]?[0-9]{1,25}(?:\.[0-9]{1,12})?", text):
        raise ValueError("provide the displayed decimal as text")
    return F(text)


def bounds(value, precision):
    if precision not in ("exact", "nearest", "approximate"):
        raise ValueError("unknown precision")
    if value is None or precision == "approximate":
        if value is not None:
            decimal(value)
        return None
    x = decimal(value)
    radius = F(1, 2 * 10**len(value.partition(".")[2])) if precision == "nearest" else 0
    return x - radius, x + radius


def pin(row):
    return tuple(label(row.get(key)) for key in PIN)


def quantities(left, right):
    """Compare two printed quantities after explicit scale conversion.

    A displayed ratio is diagnostic even when 'approximately' has no
    specified tolerance. Without a bound there is no interval decision.
    """
    if pin(left) == pin(right):
        raise ValueError("two distinct evidence locations required")
    rows = [dict(left), dict(right)]
    mismatch = [k for k in SCOPE if label(left.get(k)) != label(right.get(k))]
    out = dict(observations=rows, different=mismatch, scientificStatus="UNVERIFIED")
    values, ranges = [], []
    for row in rows:
        scale = SCALE.get(label(row.get("scale")))
        if scale is None:
            raise ValueError("unknown scale")
        v = row["value"]
        values.append(None if v is None else scale * decimal(v))
        b = bounds(v, row["precision"])
        ranges.append(None if b is None else tuple(t * scale for t in b))
    if mismatch or None in values:
        return dict(out, status="DIFFERENT_SCOPE" if mismatch else "MISSING")
    a, b = values
    out.update(displayed=list(map(str, values)), ratio=str(a / b) if b else None)
    if None in ranges:
        return dict(out, status="NEED_PRECISION")
    (l, h), (r, s) = ranges
    return dict(out, status="RECONCILE" if h < r or s < l else "NOT_RULED_OUT")


def objectives(*, source, version, location, reported, terms):
    """Each positive target is a necessary minimum. Weights sum to one.

    The score is a sum of normalized readings. Nearest rounding is treated
    conservatively, including both ties. This only checks the stated rules.
    """
    stamp = dict(source=source, version=version, location=location)
    pin(stamp)
    report = bounds(reported, "nearest")
    if not isinstance(terms, list) or not 1 <= len(terms) <= 256:
        raise ValueError("expected one or more criteria")
    checks = {}
    total = lo = hi = F(0)
    known = True
    for term in terms:
        key, op = label(term["name"]), term["minimum"]
        target, weight = decimal(term["target"]), decimal(term["weight"])
        if key in checks or target <= 0 or weight < 0 or op not in (">", ">="):
            raise ValueError("invalid criterion")
        total += weight
        interval = bounds(term["value"], term["precision"])
        if interval is None:
            checks[key] = "UNKNOWN"
            if weight:
                known = False
            continue
        a, b = interval
        lo += weight * a / target
        hi += weight * b / target
        passes = a > target if op == ">" else a >= target
        fails = b <= target if op == ">" else b < target
        checks[key] = "MET" if passes else "FAILED" if fails else "UNKNOWN"
    if total != 1:
        raise ValueError("weights must sum to one")
    status = "UNKNOWN"
    if report and known:
        status = "RECONCILE" if hi < report[0] or report[1] < lo else "NOT_RULED_OUT"
    return dict(**stamp, terms=[dict(t) for t in terms], reported=reported,
                possible=[str(lo), str(hi)] if known else None, arithmetic=status,
                criteria=checks, allMet=all(v == "MET" for v in checks.values()),
                scientificStatus="UNVERIFIED")
