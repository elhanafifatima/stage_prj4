/**
 * MongoDB helpers for product images (mongosh).
 * Usage: mongosh "<MONGODB_URI>/<DB_NAME>" mongodb_product_images.js
 *
 * Adjust database name if different from prj_stage_tech.
 */

const col = db.getCollection('products');

// --- Optional index: faster catalog filters by category ---
try {
  col.createIndex({ catalog_category: 1 }, { name: 'catalog_category_1' });
  print('Index catalog_category_1 ensured.');
} catch (e) {
  print('Index catalog_category_1: ' + e);
}

try {
  col.createIndex({ category: 1 }, { name: 'category_1' });
  print('Index category_1 ensured.');
} catch (e) {
  print('Index category_1: ' + e);
}

// --- Count documents with missing or default images ---
const badFilter = {
  $or: [
    { image_url: { $exists: false } },
    { image_url: null },
    { image_url: '' },
    { image_url: 'default' },
    { image_url: /default/i },
  ],
};

const badCount = col.countDocuments(badFilter);
print('Products with missing/default image_url: ' + badCount);

/**
 * OPTION A (recommended): Clear bad image_url so Laravel validation catches them,
 * then run: php artisan products:generate-images
 */
// col.updateMany(badFilter, { $set: { image_url: null } });
// print('Cleared bad image_url values (uncomment lines above to run).');

/**
 * OPTION B (destructive): Delete products that have no valid image.
 * Only uncomment if you intentionally want to remove those rows.
 */
// const del = col.deleteMany(badFilter);
// print('Deleted products: ' + del.deletedCount);

print('Done. Reassign images with Laravel: php artisan products:generate-images');
