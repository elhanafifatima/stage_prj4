# Catalog Organization System

This backend now includes a deterministic product organization pipeline for electronics/security catalogs.

## Goals

- Keep categories consistent and scalable.
- Avoid random internet images.
- Use deterministic local image mapping and category placeholders.
- Provide repeatable reporting for operations/admin.

## Command

Run:

`php artisan products:organize-catalog`

Options:

- `--dry-run` Analyze only, no writes.
- `--allow-delete-duplicates` Permanently delete duplicate product rows (SKU or name). **Off by default** — without this flag, duplicate rows are reported but not removed.
- `--report=<name>` Custom report filename base.

Outputs:

- `storage/app/reports/product_organization_report.json`
- `storage/app/reports/product_organization_report.csv`

## What It Does

1. **Deduplicates products** (only with `--allow-delete-duplicates`)
   - By SKU first.
   - Fallback by normalized name.
   - Keeps the richest row (longest description) and removes duplicates.

2. **Normalizes naming**
   - Trims whitespace.
   - Converts to title casing for display consistency.

3. **Infers professional category**
   - Uses taxonomy + keyword scoring from `ProductCategoryTaxonomy`.
   - Stores normalized values:
     - `category` (display label)
     - `category_key` (stable slug)
     - `category_id` (same stable slug for filtering)
     - `catalog_category` (mapped to existing catalog sections)

4. **Assigns deterministic image mapping**
   - Generates `image_filename` from product slug + id suffix.
   - Expected real product path: `/images/products/<generated-filename>`
   - If file missing, assigns category placeholder in `/images/placeholders/*`.

5. **Builds operational report**
   - Includes missing-image flag to drive future asset production.

## Taxonomy Extension

Edit `app/Support/ProductCategoryTaxonomy.php` to:

- add/remove categories,
- tune keyword matching,
- change placeholder paths.

This keeps future category growth centralized and maintainable.

