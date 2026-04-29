import csv
import json
import re
from collections import Counter


def canonical_name(name: str) -> str:
    n = name.lower().strip()
    n = re.sub(r"\b\d+\b", "", n)
    n = re.sub(r"[^a-z0-9 ]+", " ", n)
    n = re.sub(r"\s+", " ", n).strip()
    return n


def main() -> None:
    csv_path = "C:/projet-stage_tech/backend/storage/app/reports/product_organization_report.csv"
    out_json = "C:/projet-stage_tech/backend/storage/app/reports/product_quality_audit_report.json"
    out_md = "C:/projet-stage_tech/backend/storage/app/reports/product_quality_audit_report.md"

    with open(csv_path, encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))

    total = len(rows)
    name_counts = Counter(r["name"].strip().lower() for r in rows)
    prefix_counts: Counter[str] = Counter()
    suffix_counts: Counter[str] = Counter()
    brand_counts: Counter[str] = Counter()

    numbered_suffix_rows = 0
    numeric_suffix_values = []

    brands = ["secureeye", "safecam", "optiguard", "visionsecure", "hikvision", "dahua", "axis", "bosch"]

    synthetic_flags = []
    canonical_counts: Counter[str] = Counter(canonical_name(r["name"]) for r in rows)

    for row in rows:
        name = row["name"].strip()
        tokens = [t for t in re.split(r"[^a-zA-Z0-9]+", name.lower()) if t]
        if tokens:
            prefix_counts[tokens[0]] += 1
            suffix_counts[tokens[-1]] += 1

        match = re.search(r"(\d+)$", name)
        if match:
            numbered_suffix_rows += 1
            numeric_suffix_values.append(int(match.group(1)))

        lower_name = name.lower()
        for b in brands:
            if b in lower_name:
                brand_counts[b] += 1
                break

        score = 0
        reasons = []
        if re.search(r"\d+$", name):
            score += 2
            reasons.append("numbered_suffix")
        if len(tokens) <= 3:
            score += 1
            reasons.append("very_short_pattern")
        if any(t in {"camera", "cctv", "surveillance", "security"} for t in tokens):
            score += 1
            reasons.append("generic_term_heavy")
        if len(tokens) >= 2 and len(set(tokens)) <= 2:
            score += 1
            reasons.append("low_token_variance")
        synthetic_flags.append((name, score, reasons))

    likely_dup_groups = {k: v for k, v in canonical_counts.items() if k and v > 1}
    likely_dup_rows = sum(v - 1 for v in likely_dup_groups.values())
    exact_dup_rows = sum(v - 1 for v in name_counts.values() if v > 1)

    realistic_like = sum(1 for _, s, _ in synthetic_flags if s <= 1)
    synthetic_like = sum(1 for _, s, _ in synthetic_flags if s >= 3)
    uncertain = total - realistic_like - synthetic_like

    recat_rules = [
        ("DVR / NVR Systems", [r"\bdvr\b", r"\bnvr\b", r"\bxvr\b", r"recorder", r"video recorder"]),
        ("Networking Equipment", [r"router", r"switch", r"ethernet", r"poe", r"wifi", r"access point", r"gateway"]),
        ("Storage Devices", [r"\bssd\b", r"\bhdd\b", r"hard drive", r"nas", r"memory", r"sd card", r"storage"]),
        ("Smart Home Devices", [r"smart", r"doorbell", r"smart lock", r"home automation", r"iot"]),
        ("Electronic Components", [r"sensor", r"module", r"pcb", r"board", r"microcontroller", r"relay"]),
        ("Accessories", [r"cable", r"adapter", r"bracket", r"mount", r"battery", r"charger", r"tripod"]),
    ]

    recat_candidates = []
    for row in rows:
        n = row["name"].lower()
        for target, patterns in recat_rules:
            if any(re.search(p, n) for p in patterns):
                if row.get("category", "").strip().lower() != target.lower():
                    recat_candidates.append(
                        {
                            "id": row.get("id", ""),
                            "name": row.get("name", ""),
                            "current_category": row.get("category", ""),
                            "suggested_category": target,
                        }
                    )
                break

    recat_by_target = Counter(x["suggested_category"] for x in recat_candidates)

    realistic_pct = round((realistic_like / total * 100) if total else 0, 2)
    synthetic_pct = round((synthetic_like / total * 100) if total else 0, 2)
    uncertain_pct = round((uncertain / total * 100) if total else 0, 2)
    dup_pct = round((likely_dup_rows / total * 100) if total else 0, 2)
    numbered_pct = round((numbered_suffix_rows / total * 100) if total else 0, 2)

    if synthetic_pct >= 60 or dup_pct >= 20:
        decision = "FULL_REBUILD"
    elif synthetic_pct >= 30 or dup_pct >= 10:
        decision = "PARTIAL_REPLACEMENT"
    else:
        decision = "CLEAN_EXISTING"

    sequence_stats = {}
    if numeric_suffix_values:
        mn = min(numeric_suffix_values)
        mx = max(numeric_suffix_values)
        span = max(1, mx - mn + 1)
        sequence_stats = {
            "min": mn,
            "max": mx,
            "unique_count": len(set(numeric_suffix_values)),
            "coverage_ratio": round(len(set(numeric_suffix_values)) / span, 3),
        }

    report = {
        "summary": {
            "total_products": total,
            "realistic_percent": realistic_pct,
            "synthetic_percent": synthetic_pct,
            "uncertain_percent": uncertain_pct,
            "duplicate_percent_estimate": dup_pct,
        },
        "signals": {
            "numbered_suffix_rows": numbered_suffix_rows,
            "numbered_suffix_percent": numbered_pct,
            "top_prefixes": prefix_counts.most_common(12),
            "top_suffixes": suffix_counts.most_common(12),
            "detected_sequence_stats": sequence_stats,
            "likely_duplicate_groups_count": len(likely_dup_groups),
            "likely_duplicate_rows": likely_dup_rows,
            "exact_duplicate_name_rows": exact_dup_rows,
            "brand_token_distribution": brand_counts.most_common(),
        },
        "top_synthetic_examples": [
            {"name": n, "score": s, "reasons": r}
            for n, s, r in sorted(synthetic_flags, key=lambda x: x[1], reverse=True)[:30]
        ],
        "recategorization_candidates": {
            "count": len(recat_candidates),
            "by_target": dict(recat_by_target),
            "sample": recat_candidates[:80],
        },
        "recommendation": {
            "decision": decision,
            "rationale": "High synthetic naming and monolithic categorization indicate non-production catalog quality.",
            "actions": [
                "Freeze catalog ingestion until naming + taxonomy constraints are enforced.",
                "Introduce strict product schema validation (brand, model, category_key, image_filename, specs completeness).",
                "Reject auto-generated numbered names unless tied to verifiable SKU/model.",
                "Replace placeholder-heavy rows with vetted supplier feeds and licensed assets.",
                "Run human QA sampling on at least 20% of catalog before go-live.",
            ],
        },
    }

    with open(out_json, "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)

    lines = [
        "# Product Quality Audit Report",
        "",
        f"- Total products: **{total}**",
        f"- Realistic-looking: **{realistic_pct}%**",
        f"- Synthetic/fake-looking: **{synthetic_pct}%**",
        f"- Estimated duplicate rows: **{dup_pct}%**",
        f"- Recommendation: **{decision}**",
        "",
        "## Critical Findings",
        f"- Numbered suffix naming: {numbered_suffix_rows}/{total} ({numbered_pct}%)",
        f"- Recategorization candidates found: {len(recat_candidates)}",
        f"- Likely duplicate rows (canonicalized name): {likely_dup_rows}",
        "",
        "## Top Prefixes",
    ]
    for key, value in prefix_counts.most_common(10):
        lines.append(f"- {key}: {value}")
    lines += [
        "",
        "## Actions",
        "- Freeze catalog ingestion until naming + taxonomy constraints are enforced.",
        "- Introduce strict product schema validation (brand, model, category_key, image_filename, specs completeness).",
        "- Reject auto-generated numbered names unless tied to verifiable SKU/model.",
        "- Replace placeholder-heavy rows with vetted supplier feeds and licensed assets.",
        "- Run human QA sampling on at least 20% of catalog before go-live.",
    ]

    with open(out_md, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))

    print(f"WROTE {out_json}")
    print(f"WROTE {out_md}")
    print(f"DECISION {decision}")
    print(f"SYNTHETIC_PERCENT {synthetic_pct}")
    print(f"DUPLICATE_PERCENT {dup_pct}")
    print(f"RECAT_COUNT {len(recat_candidates)}")


if __name__ == "__main__":
    main()

