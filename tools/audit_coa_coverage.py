#!/usr/bin/env python3
"""Audit COA coverage for every product variant on the 33 Degrees storefront.

Hits the PUBLIC read API (no secrets) and reports, per product, which size
variants have a published COA and which do not. A variant is "covered" when a
lab_result exists whose variant_size matches the variant AND which has a coa_url.

Usage:  python3 tools/audit_coa_coverage.py [--all] [--json]
  --all   also list covered variants (default: only gaps)
  --json  machine-readable output
Env:  THIRTY3_API_BASE overrides the API root.
"""
import sys, json, urllib.request

API = __import__("os").environ.get(
    "THIRTY3_API_BASE",
    "https://web-production-a7a6.up.railway.app/api/v1",
).rstrip("/")

def get(path):
    with urllib.request.urlopen(f"{API}/{path}", timeout=30) as r:
        return json.load(r)

def norm(s):
    return (s or "").strip().lower().replace(" ", "")

def slugs():
    data = get("products/?page_size=200")
    items = data.get("results", data) if isinstance(data, dict) else data
    return [p["slug"] for p in items]

def main():
    show_all = "--all" in sys.argv
    as_json = "--json" in sys.argv
    report = []
    for slug in slugs():
        try:
            p = get(f"products/{slug}/")
        except Exception as e:
            report.append({"slug": slug, "error": str(e)}); continue
        variants = p.get("variants") or []
        labs = [l for l in (p.get("lab_results") or []) if l and l.get("coa_url")]
        covered = {norm(l.get("variant_size")) for l in labs}
        rows = []
        for v in variants:
            size = v.get("size")
            rows.append({
                "size": size,
                "stock": v.get("stock_quantity"),
                "covered": norm(size) in covered,
            })
        # products with no variants at all: treat as single, covered if any coa
        if not variants:
            rows.append({"size": "(single)", "stock": p.get("stock_quantity"),
                         "covered": len(labs) > 0})
        report.append({"slug": slug, "name": p.get("name"),
                       "coa_count": len(labs), "variants": rows})

    if as_json:
        print(json.dumps(report, indent=2)); return

    total_gaps = total_gaps_instock = 0
    print(f"COA COVERAGE AUDIT  ({API})\n" + "=" * 60)
    for r in sorted(report, key=lambda x: x.get("name") or x["slug"]):
        if "error" in r:
            print(f"\n{r['slug']}: ERROR {r['error']}"); continue
        gaps = [v for v in r["variants"] if not v["covered"]]
        if not gaps and not show_all:
            continue
        print(f"\n{r['name']}  [{r['coa_count']} COA(s)]")
        for v in r["variants"]:
            if v["covered"] and not show_all:
                continue
            mark = "OK " if v["covered"] else "NO "
            stock = v["stock"]
            instock = isinstance(stock, int) and stock > 0
            tag = "" if v["covered"] else ("  <-- IN STOCK" if instock else "  (out of stock)")
            print(f"   [{mark}] {v['size']:<10} stock={stock}{tag}")
            if not v["covered"]:
                total_gaps += 1
                if instock: total_gaps_instock += 1
    print("\n" + "=" * 60)
    print(f"TOTAL variant gaps: {total_gaps}  (in stock: {total_gaps_instock})")

if __name__ == "__main__":
    main()
