import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiCreateProduct, apiUpdateProduct } from '../api/adminApi.js'
import { fetchProduct } from '../api/products.js'
import { useToast } from '../context/ToastContext.jsx'
import { humanTextError, nonNegativeIntError, positiveAmountError } from '../lib/formValidation.js'
import { buildProductImagePathFromRow } from '../lib/productImagePath.js'
import { ADMIN } from '../theme/precisionLens.js'

const bg = '#000000'
const card = '#1E1E1E'
const accent = ADMIN.red
const muted = '#8B949E'

const inputCls =
  'mt-1 w-full rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-600/25'
const labelCls = 'text-xs font-semibold uppercase tracking-wider'

export default function AdminProductEdit() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [form, setForm] = useState({
    sku: '',
    name: '',
    description: '',
    price: '',
    category: '',
    image_url: '',
    stock_quantity: '0',
    section: '',
    badge: '',
    catalog_category: '',
    image_name: '',
    brand: '',
    rating: '',
    catalog_sort_order: '',
    sort_order: '',
    warehouse: 'WH-01',
    warehouse_row: 'R-1',
    warehouse_section: 'SEC-1',
  })

  useEffect(() => {
    if (isNew) {
      return undefined
    }
    let c = false
    ;(async () => {
      try {
        const p = await fetchProduct(id)
        if (c) {
          return
        }
        setForm({
          sku: p.sku ?? '',
          name: p.name ?? '',
          description: p.description ?? '',
          price: String(p.price ?? ''),
          category: p.category ?? '',
          image_url: p.image_url ?? '',
          stock_quantity: String(p.stock_quantity ?? 0),
          section: p.section ?? '',
          badge: p.badge ?? '',
          catalog_category: p.catalog_category ?? '',
          image_name: p.image_name ?? '',
          brand: p.brand ?? '',
          rating: p.rating != null ? String(p.rating) : '',
          catalog_sort_order: p.catalog_sort_order != null ? String(p.catalog_sort_order) : '',
          sort_order: p.sort_order != null ? String(p.sort_order) : '',
          warehouse: p.warehouse ?? 'WH-01',
          warehouse_row: p.warehouse_row ?? 'R-1',
          warehouse_section: p.warehouse_section ?? 'SEC-1',
        })
      } catch (e) {
        if (!c) {
          showToast(e?.message || 'Failed to load product', 'error')
          navigate('/admin/stock')
        }
      } finally {
        if (!c) {
          setLoading(false)
        }
      }
    })()
    return () => {
      c = true
    }
  }, [id, isNew, navigate, showToast])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const toPayload = () => {
    const price = Number.parseFloat(form.price)
    const stock = Number.parseInt(form.stock_quantity, 10)
    const rating = form.rating === '' ? null : Number.parseFloat(form.rating)
    const catSort = form.catalog_sort_order === '' ? null : Number.parseInt(form.catalog_sort_order, 10)
    const sortOrder = form.sort_order === '' ? null : Number.parseInt(form.sort_order, 10)

    return {
      sku: form.sku.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number.isFinite(price) ? price : 0,
      category: form.category.trim() || null,
      image_url: form.image_url.trim() || null,
      stock_quantity: Number.isFinite(stock) && stock >= 0 ? stock : 0,
      section: form.section.trim() || null,
      badge: form.badge.trim() || null,
      catalog_category: form.catalog_category.trim() || null,
      image_name: form.image_name.trim() || null,
      brand: form.brand.trim() || null,
      rating: rating != null && Number.isFinite(rating) ? rating : null,
      catalog_sort_order: catSort,
      sort_order: sortOrder,
      warehouse: form.warehouse.trim() || null,
      warehouse_row: form.warehouse_row.trim() || null,
      warehouse_section: form.warehouse_section.trim() || null,
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const err = {}
    if (!form.sku.trim()) err.sku = 'SKU is required.'
    const nErr = humanTextError(form.name, 2)
    if (nErr || !form.name.trim()) err.name = nErr || 'Name is required.'
    const pErr = positiveAmountError(form.price)
    if (pErr) err.price = pErr
    const stErr = nonNegativeIntError(form.stock_quantity, 'Stock')
    if (stErr) err.stock_quantity = stErr
    const hasNamed =
      form.image_name.trim() !== '' &&
      form.catalog_category.trim() !== '' &&
      buildProductImagePathFromRow({
        image_name: form.image_name,
        catalog_category: form.catalog_category,
      }) !== ''
    if (hasNamed) {
      // image_url derived server-side from image_name + catalog_category
    } else if (!form.image_url.trim() || form.image_url.trim().toLowerCase() === 'default') {
      err.image_url = 'Provide image file name + catalog category, or an HTTPS URL, or a full /images/products/... path.'
    } else {
      const value = form.image_url.trim()
      if (value.startsWith('/images/products/')) {
        const ok = /^\/images\/products\/[a-z0-9._-]+\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|svg|avif)$/i.test(value)
        if (!ok) err.image_url = 'Local path must look like /images/products/category-folder/file.jpg'
      } else {
        try {
          const u = new URL(value)
          if (u.protocol !== 'https:') err.image_url = 'Image URL must use HTTPS.'
        } catch {
          err.image_url = 'Image URL must be a valid https URL.'
        }
      }
    }
    setFormErrors(err)
    if (Object.keys(err).length > 0) {
      return
    }
    setSaving(true)
    try {
      const payload = toPayload()
      if (isNew) {
        const created = await apiCreateProduct(payload)
        showToast('Product created.', 'success')
        navigate(`/admin/products/${created.id}/edit`)
      } else {
        await apiUpdateProduct(id, payload)
        showToast('Product updated.', 'success')
        navigate('/admin/stock')
      }
    } catch (err) {
      showToast(err?.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-full px-6 py-10" style={{ backgroundColor: bg }}>
        <p style={{ color: muted }}>Loading product…</p>
      </div>
    )
  }

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: bg }}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{isNew ? 'New product' : 'Edit product'}</h1>
            <p className="mt-1 text-sm" style={{ color: muted }}>
              Stored in MongoDB. Warehouse fields power the layout map.
            </p>
          </div>
          <Link to="/admin/stock" className="text-sm font-medium hover:underline" style={{ color: accent }}>
            ← Stock list
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} style={{ color: muted }}>
                SKU *
              </label>
              <input
                className={inputCls}
                value={form.sku}
                onChange={(e) => {
                  set('sku', e.target.value)
                  if (formErrors.sku) setFormErrors((x) => ({ ...x, sku: undefined }))
                }}
                required
              />
              {formErrors.sku ? <p className="mt-1 text-xs text-red-400">{formErrors.sku}</p> : null}
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Name *
              </label>
              <input
                className={inputCls}
                value={form.name}
                onChange={(e) => {
                  set('name', e.target.value)
                  if (formErrors.name) setFormErrors((x) => ({ ...x, name: undefined }))
                }}
                required
              />
              {formErrors.name ? <p className="mt-1 text-xs text-red-400">{formErrors.name}</p> : null}
            </div>
          </div>
          <div>
            <label className={labelCls} style={{ color: muted }}>
              Description
            </label>
            <textarea
              className={`${inputCls} min-h-[100px]`}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Price *
              </label>
              <input
                className={inputCls}
                type="number"
                step="0.01"
                min="0.01"
                value={form.price}
                onChange={(e) => {
                  set('price', e.target.value)
                  if (formErrors.price) setFormErrors((x) => ({ ...x, price: undefined }))
                }}
              />
              {formErrors.price ? <p className="mt-1 text-xs text-red-400">{formErrors.price}</p> : null}
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Stock *
              </label>
              <input
                className={inputCls}
                type="text"
                inputMode="numeric"
                value={form.stock_quantity}
                onChange={(e) => {
                  set('stock_quantity', e.target.value.replace(/\D/g, ''))
                  if (formErrors.stock_quantity) setFormErrors((x) => ({ ...x, stock_quantity: undefined }))
                }}
              />
              {formErrors.stock_quantity ? <p className="mt-1 text-xs text-red-400">{formErrors.stock_quantity}</p> : null}
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Category
              </label>
              <input className={inputCls} value={form.category} onChange={(e) => set('category', e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Image file name (basename)
              </label>
              <input
                className={inputCls}
                type="text"
                placeholder="surveillance-product-01.jpg"
                value={form.image_name}
                onChange={(e) => {
                  set('image_name', e.target.value)
                  if (formErrors.image_url) setFormErrors((x) => ({ ...x, image_url: undefined }))
                }}
              />
              <p className="mt-1 text-[11px]" style={{ color: muted }}>
                Used with catalog category to build <code className="text-white/80">/images/products/…</code>
              </p>
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Image URL (optional if file name set)
              </label>
              <input
                className={inputCls}
                type="text"
                inputMode="text"
                placeholder="https://... or /images/products/…/file.jpg"
                value={form.image_url}
                onChange={(e) => {
                  set('image_url', e.target.value)
                  if (formErrors.image_url) setFormErrors((x) => ({ ...x, image_url: undefined }))
                }}
              />
            </div>
          </div>
          {formErrors.image_url ? <p className="text-xs text-red-400">{formErrors.image_url}</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Homepage section
              </label>
              <input className={inputCls} value={form.section} onChange={(e) => set('section', e.target.value)} placeholder="monitoring_main, essential…" />
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Catalog category (for image path)
              </label>
              <input
                className={inputCls}
                value={form.catalog_category}
                onChange={(e) => {
                  set('catalog_category', e.target.value)
                  if (formErrors.image_url) setFormErrors((x) => ({ ...x, image_url: undefined }))
                }}
                placeholder="surveillance_cameras…"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Brand
              </label>
              <input className={inputCls} value={form.brand} onChange={(e) => set('brand', e.target.value)} />
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Rating
              </label>
              <input className={inputCls} type="number" step="0.1" min="0" max="5" value={form.rating} onChange={(e) => set('rating', e.target.value)} />
            </div>
            <div>
              <label className={labelCls} style={{ color: muted }}>
                Badge
              </label>
              <input className={inputCls} value={form.badge} onChange={(e) => set('badge', e.target.value)} />
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-5">
            <p className="text-sm font-semibold text-white">Warehouse location</p>
            <p className="mt-1 text-xs" style={{ color: muted }}>
              Shown on the warehouse map; use consistent codes (e.g. WH-01, R-3, SEC-12).
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls} style={{ color: muted }}>
                  Warehouse
                </label>
                <input className={inputCls} value={form.warehouse} onChange={(e) => set('warehouse', e.target.value)} />
              </div>
              <div>
                <label className={labelCls} style={{ color: muted }}>
                  Row
                </label>
                <input className={inputCls} value={form.warehouse_row} onChange={(e) => set('warehouse_row', e.target.value)} />
              </div>
              <div>
                <label className={labelCls} style={{ color: muted }}>
                  Section
                </label>
                <input className={inputCls} value={form.warehouse_section} onChange={(e) => set('warehouse_section', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-black disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              {saving ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}
            </button>
            <Link
              to="/admin/stock"
              className="rounded-lg border border-white/20 px-6 py-2.5 text-sm font-medium text-white/90 hover:bg-white/5"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
