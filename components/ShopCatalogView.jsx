'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { productAlt } from '@/lib/alt';
import Link from '@/components/Link';
import Image from 'next/image';
import { useApp } from './Providers';
import { Icon } from './Chrome';
import { firstOpenIndex, variantOpen, soldOutText } from '@/lib/variants';

const fromPrice = (p) => {
  if (Array.isArray(p.variants) && p.variants.length > 0) {
    const prices = p.variants.map((v) => Number(v.price)).filter((n) => !isNaN(n) && n > 0);
    if (prices.length > 0) return Math.min(...prices);
  }
  return Number(p.price) || 0;
};

/* ─────────────────────────────────────────────────────────────
   Individual Product Card (Dual-Image Hover Flip + Quick Variant)
   ───────────────────────────────────────────────────────────── */
export function ShopProductCard({ product }) {
  const { lang, money, addItem } = useApp();
  const isAr = lang === 'ar';

  const variants = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants : null;
  const [selectedVariant, setSelectedVariant] = useState(variants ? variants[firstOpenIndex(variants)] : null);

  // Dual Image URLs for interactive hover flip
  const primaryImg =
    product.primary_image ||
    (product.images && product.images[0]?.url) ||
    product.image ||
    '/images/story.jpg';

  const secondaryImg =
    product.secondary_image ||
    (product.images && product.images[1]?.url) ||
    (product.gallery && product.gallery[1]) ||
    null;

  const currentPrice = selectedVariant ? Number(selectedVariant.price) : Number(product.price || fromPrice(product));
  const hasVariants = variants && variants.length > 1;
  // Backend size (e.g. 100ml, 5x5ml Set, 10 Tabs) — shown as a single pill when no 10ml option exists
  const baseSize = product.size_label || product.size || '';

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1, selectedVariant || variants?.[0]);
  };

  const familyLabel = product.fragrance_family || (isAr ? product.name_ar : product.category_name) || '';

  return (
    <div className="sh-card group">
      <Link href={`/fragrance/${product.slug}`} className="sh-card-link" aria-label={product.name}>
        {/* Media Frame with Dual Image Flip */}
        <div className="sh-media">
          <Image
            src={primaryImg}
            alt={productAlt(product, lang) || 'Alaynaas Perfume'}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`sh-img-primary ${secondaryImg ? 'group-hover:opacity-0' : 'group-hover:scale-[1.05]'}`}
            loading="lazy"
          />
          {secondaryImg && (
            <Image
              src={secondaryImg}
              alt={productAlt(product, lang, 1)}
              aria-hidden="true"
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="sh-img-secondary"
              loading="lazy"
            />
          )}

          {/* Badges */}
          <div className="sh-badges">
            {Boolean(product.is_limited_edition) && (
              <span className="sh-badge-pill sh-badge-gold">
                {isAr ? 'إصدار محدود' : 'Limited Edition'}
              </span>
            )}
            {product.in_stock === false && (
              <span className="sh-badge-pill sh-badge-muted">
                {isAr ? 'نفد' : 'Sold Out'}
              </span>
            )}
          </div>
        </div>

        {/* Product Details Bar */}
        <div className="sh-details">
          <div className="sh-info">
            <h3 className="sh-name truncate">
              {isAr && product.name_ar ? product.name_ar : product.name}
            </h3>
            {familyLabel && <p className="sh-family">{familyLabel}</p>}
          </div>

          <div className="sh-price-wrap">
            <span className="sh-price">
              {money(currentPrice)}
            </span>
          </div>
        </div>
      </Link>

      {/* Quick Add Bar & Size Pills */}
      <div className="sh-actions">
        {hasVariants ? (
          <div className="sh-variant-pills" role="group" aria-label="Select size">
            {variants.map((v) => {
              const active = selectedVariant?.key === v.key;
              return (
                <button
                  key={v.key}
                  type="button"
                  className={`sh-v-btn ${active ? 'active' : ''}`}
                  disabled={!variantOpen(v)}
                  title={variantOpen(v) ? undefined : soldOutText(isAr)}
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedVariant(v);
                  }}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        ) : (
          baseSize && !product.is_set && (
            <div className="sh-variant-pills" role="group" aria-label="Size">
              <span className="sh-v-btn active">{baseSize}</span>
            </div>
          )
        )}

        <button
          type="button"
          className="sh-add-btn"
          onClick={handleQuickAdd}
          disabled={product.in_stock === false}
        >
          {product.in_stock === false
            ? isAr ? 'غير متوفر' : 'Out of stock'
            : isAr ? 'أضف للسلة' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Shop catalogue: category tabs + sort on a slim sticky bar, everything else in a filter drawer.
   Every option is built from the products themselves, so no filter can lead to an empty page.
   ───────────────────────────────────────────────────────────── */
// Preferred order of the category tabs; categories not listed here follow alphabetically
const CAT_ORDER = ['perfumes', 'exclusive-creations', 'concentrated-oils', 'bakhoor', 'oud-maattar', 'discovery-sets'];
// Old category links (menus, journal, QR codes) that still point at earlier slugs
const CAT_ALIASES = { 'eau-de-parfum': 'perfumes', sets: 'discovery-sets', 'travel-sets': 'discovery-sets' };
const GENDERS = [
  { slug: 'unisex', en: 'Unisex', ar: 'للجنسين' },
  { slug: 'men', en: 'For him', ar: 'رجالي' },
  { slug: 'women', en: 'For her', ar: 'نسائي' },
];
const PRICE_BANDS = [
  { slug: 'under-100', en: 'Under AED 100', ar: 'أقل من 100 د.إ', test: (n) => n < 100 },
  { slug: '100-499', en: 'AED 100 to 499', ar: 'من 100 إلى 499 د.إ', test: (n) => n >= 100 && n < 500 },
  { slug: '500-plus', en: 'AED 500 and above', ar: '500 د.إ فأكثر', test: (n) => n >= 500 },
];
const SORTS = [
  { slug: 'featured', en: 'Featured', ar: 'المميز' },
  { slug: 'newest', en: 'Newest', ar: 'الأحدث' },
  { slug: 'price-asc', en: 'Price: low to high', ar: 'السعر: من الأقل' },
  { slug: 'price-desc', en: 'Price: high to low', ar: 'السعر: من الأعلى' },
  { slug: 'name-asc', en: 'Name A to Z', ar: 'الاسم أبجدياً' },
];

const catOf = (p) => p.category_slug || p.category || '';
const famsOf = (p) => String(p.family_slugs || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
function genderOf(p) {
  const g = String(p.gender || '').toLowerCase();
  if (/women|female|her/.test(g)) return 'women';
  if (/\bmen\b|^men|male|him/.test(g)) return 'men';
  return 'unisex';
}
// Bottle sizes in ml (sets and bakhoor tabs have no ml size and are left out of this filter)
function sizesOf(p) {
  const labels = [p.size_label, ...(Array.isArray(p.variants) ? p.variants.map((v) => v.label || v.key) : [])];
  return [...new Set(labels.map((l) => String(l || '').replace(/\s+/g, '').toLowerCase()).filter((l) => /^\d+ml$/.test(l)))];
}
const inStock = (p) => p.in_stock !== false && (!Array.isArray(p.variants) || !p.variants.length || p.variants.some(variantOpen));
const pretty = (slug) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" />
    </svg>
  );
}

function FacetGroup({ title, children }) {
  return (
    <fieldset className="shf-group">
      <legend>{title}</legend>
      <div className="shf-options">{children}</div>
    </fieldset>
  );
}
function FacetOption({ type = 'checkbox', name, checked, onChange, label, count }) {
  return (
    <label className={`shf-opt ${checked ? 'on' : ''}`}>
      <input type={type} name={name} checked={checked} onChange={onChange} />
      <span className="shf-mark" aria-hidden="true" />
      <span className="shf-opt-label">{label}</span>
      <span className="shf-opt-count">{count}</span>
    </label>
  );
}

export function ShopCatalogView({
  initialProducts = [],
  categories = [],
  families = [],
  initialCategory = 'all',
  initialFamily = 'all',
  initialQuery = '',
}) {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const T = (o) => (isAr ? o.ar : o.en);

  const products = initialProducts;
  const resolveCat = (c) => {
    const slug = CAT_ALIASES[c] || c;
    return slug && slug !== 'all' && products.some((p) => catOf(p) === slug) ? slug : 'all';
  };

  const [cat, setCat] = useState(() => resolveCat(initialCategory));
  const [fams, setFams] = useState(() => (initialFamily && initialFamily !== 'all' ? initialFamily.split(',') : []));
  const [gender, setGender] = useState('all');
  const [sizes, setSizes] = useState([]);
  const [prices, setPrices] = useState([]);
  const [stockOnly, setStockOnly] = useState(false);
  const [q, setQ] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('featured');
  const [open, setOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 90);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Drawer: lock the page, close on Escape, focus the close button
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [open]);

  // Keep the address shareable: /shop?category=perfumes&family=woody&q=oud
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const set = (k, v) => (v ? sp.set(k, v) : sp.delete(k));
    set('category', cat !== 'all' ? cat : '');
    set('family', fams.join(','));
    set('q', q.trim());
    const qs = sp.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [cat, fams, q]);

  // One test per filter, so each option can be counted against all the other active filters
  const tests = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return {
      q: (p) => !needle || [p.name, p.name_ar, p.short_description, p.short_description_ar, p.family_slugs, p.category_name]
        .some((v) => String(v || '').toLowerCase().includes(needle)),
      cat: (p) => cat === 'all' || catOf(p) === cat,
      fams: (p) => !fams.length || famsOf(p).some((f) => fams.includes(f)),
      gender: (p) => gender === 'all' || genderOf(p) === gender,
      sizes: (p) => !sizes.length || sizesOf(p).some((s) => sizes.includes(s)),
      prices: (p) => !prices.length || PRICE_BANDS.some((b) => prices.includes(b.slug) && b.test(fromPrice(p))),
      stock: (p) => !stockOnly || inStock(p),
    };
  }, [q, cat, fams, gender, sizes, prices, stockOnly]);
  const matchExcept = useCallback((p, skip) => Object.entries(tests).every(([k, fn]) => k === skip || fn(p)), [tests]);

  const facets = useMemo(() => {
    const count = (skip, pick) => {
      const m = new Map();
      products.forEach((p) => { if (matchExcept(p, skip)) pick(p).forEach((v) => m.set(v, (m.get(v) || 0) + 1)); });
      return m;
    };
    // Categories: name from the products, counted with every filter except category
    const catNames = new Map();
    products.forEach((p) => catOf(p) && !catNames.has(catOf(p)) && catNames.set(catOf(p), {
      en: p.category_name || categories.find((c) => c.slug === catOf(p))?.name || pretty(catOf(p)),
      ar: p.category_name_ar || categories.find((c) => c.slug === catOf(p))?.name_ar || p.category_name || pretty(catOf(p)),
    }));
    const catCount = count('cat', (p) => [catOf(p)]);
    const cats = [...catNames.entries()]
      .map(([slug, name]) => ({ slug, ...name, count: catCount.get(slug) || 0 }))
      .sort((a, b) => {
        const ia = CAT_ORDER.indexOf(a.slug), ib = CAT_ORDER.indexOf(b.slug);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.en.localeCompare(b.en);
      });
    const famCount = count('fams', famsOf);
    const famAll = new Set(products.flatMap(famsOf));
    const famList = [...famAll].map((slug) => {
      const f = families.find((x) => x.slug === slug);
      return { slug, en: f?.name || pretty(slug), ar: f?.name_ar || f?.name || pretty(slug), count: famCount.get(slug) || 0 };
    }).sort((a, b) => b.count - a.count || a.en.localeCompare(b.en));
    const genCount = count('gender', (p) => [genderOf(p)]);
    const sizeCount = count('sizes', sizesOf);
    const sizeAll = [...new Set(products.flatMap(sizesOf))].sort((a, b) => parseFloat(b) - parseFloat(a));
    const priceCount = count('prices', (p) => PRICE_BANDS.filter((b) => b.test(fromPrice(p))).map((b) => b.slug));
    const stockCount = products.filter((p) => matchExcept(p, 'stock') && inStock(p)).length;
    return {
      cats,
      fams: famList,
      genders: GENDERS.map((g) => ({ ...g, count: genCount.get(g.slug) || 0 })).filter((g) => products.some((p) => genderOf(p) === g.slug)),
      sizes: sizeAll.map((s) => ({ slug: s, en: s, ar: s.replace('ml', ' مل'), count: sizeCount.get(s) || 0 })),
      prices: PRICE_BANDS.map((b) => ({ ...b, count: priceCount.get(b.slug) || 0 })).filter((b) => products.some((p) => b.test(fromPrice(p)))),
      stockCount,
    };
  }, [products, categories, families, matchExcept]);

  const list = useMemo(() => {
    const out = products.filter((p) => matchExcept(p, null));
    const by = {
      'price-asc': (a, b) => fromPrice(a) - fromPrice(b),
      'price-desc': (a, b) => fromPrice(b) - fromPrice(a),
      'name-asc': (a, b) => String(a.name || '').localeCompare(String(b.name || '')),
      newest: (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
      featured: (a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0) || (inStock(b) ? 1 : 0) - (inStock(a) ? 1 : 0),
    }[sortBy];
    return by ? out.sort(by) : out;
  }, [products, matchExcept, sortBy]);

  // Active drawer filters as removable chips
  const chips = [
    ...(q.trim() ? [{ k: 'q', label: `"${q.trim()}"`, clear: () => setQ('') }] : []),
    ...fams.map((f) => ({ k: `f-${f}`, label: T(facets.fams.find((x) => x.slug === f) || { en: pretty(f), ar: pretty(f) }), clear: () => setFams((v) => v.filter((x) => x !== f)) })),
    ...(gender !== 'all' ? [{ k: 'g', label: T(GENDERS.find((g) => g.slug === gender)), clear: () => setGender('all') }] : []),
    ...sizes.map((s) => ({ k: `s-${s}`, label: isAr ? s.replace('ml', ' مل') : s, clear: () => setSizes((v) => v.filter((x) => x !== s)) })),
    ...prices.map((b) => ({ k: `p-${b}`, label: T(PRICE_BANDS.find((x) => x.slug === b)), clear: () => setPrices((v) => v.filter((x) => x !== b)) })),
    ...(stockOnly ? [{ k: 'st', label: isAr ? 'المتوفر فقط' : 'In stock', clear: () => setStockOnly(false) }] : []),
  ];
  const clearDrawer = () => { setQ(''); setFams([]); setGender('all'); setSizes([]); setPrices([]); setStockOnly(false); };
  const clearAll = () => { clearDrawer(); setCat('all'); };
  const n = list.length;
  const pieces = (k) => `${k} ${isAr ? 'قطعة' : k === 1 ? 'piece' : 'pieces'}`;

  return (
    <div className="sh-page">
      <section className="sh-head-sec">
        <div className="sh-container">
          <p className="label sh-kicker">{isAr ? 'الكتالوج الكامل' : 'The full catalogue'}</p>
          <div className="sh-title-row">
            <h1 className="sh-page-title">{isAr ? 'تسوّق العطور والبخور والعود' : 'Shop perfume, bakhoor and oud'}</h1>
            <p className="label sh-count" aria-live="polite">{pieces(n)}</p>
          </div>
        </div>
      </section>

      {/* Slim sticky bar: filter button, category tabs, sort */}
      <section className={`sh-filter-bar shf-bar ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="sh-container">
          <div className="shf-row">
            <button type="button" className={`shf-open ${chips.length ? 'has' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
              <FilterIcon />
              <span>{isAr ? 'تصفية' : 'Filters'}</span>
              {chips.length > 0 && <b className="shf-badge">{chips.length}</b>}
            </button>
            <div className="shf-tabs" role="group" aria-label={isAr ? 'الفئات' : 'Categories'}>
              <button type="button" aria-pressed={cat === 'all'} className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>
                {isAr ? 'الكل' : 'All'}
              </button>
              {facets.cats.map((c) => (
                <button key={c.slug} type="button" aria-pressed={cat === c.slug} className={cat === c.slug ? 'on' : ''} disabled={!c.count && cat !== c.slug} onClick={() => setCat(c.slug)}>
                  {T(c)}<sup>{c.count}</sup>
                </button>
              ))}
            </div>
            <label className="shf-sort">
              <span className="sr-only">{isAr ? 'الترتيب' : 'Sort by'}</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="sh-sort-select">
                {SORTS.map((s) => <option key={s.slug} value={s.slug}>{T(s)}</option>)}
              </select>
            </label>
          </div>
          {chips.length > 0 && (
            <div className="shf-chips">
              {chips.map((c) => (
                <button key={c.k} type="button" className="shf-chip" onClick={c.clear} aria-label={`${isAr ? 'إزالة' : 'Remove'} ${c.label}`}>
                  {c.label}<span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className="sh-reset-link" onClick={clearDrawer}>{isAr ? 'مسح الكل' : 'Clear all'}</button>
            </div>
          )}
        </div>
      </section>

      {/* Filter drawer */}
      <div className={`shf-wrap ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="shf-scrim" onClick={() => setOpen(false)} />
        <aside className="shf-drawer" role="dialog" aria-modal="true" aria-label={isAr ? 'تصفية المنتجات' : 'Filter products'}>
          <div className="shf-head">
            <h2>{isAr ? 'تصفية' : 'Filter'}</h2>
            <button ref={closeRef} type="button" className="shf-x" onClick={() => setOpen(false)} aria-label={isAr ? 'إغلاق' : 'Close'}><Icon n="close" size={18} /></button>
          </div>
          <div className="shf-body" data-lenis-prevent>
            <label className="shf-search">
              <Icon n="search" size={16} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={isAr ? 'ابحث باسم العطر أو النوتة' : 'Search by name or note'} aria-label={isAr ? 'بحث' : 'Search'} />
            </label>

            {facets.fams.length > 0 && (
              <FacetGroup title={isAr ? 'العائلة العطرية' : 'Scent family'}>
                {facets.fams.map((f) => (
                  <FacetOption key={f.slug} checked={fams.includes(f.slug)} onChange={() => setFams((v) => toggle(v, f.slug))} label={T(f)} count={f.count} />
                ))}
              </FacetGroup>
            )}

            {facets.genders.length > 1 && (
              <FacetGroup title={isAr ? 'لمن' : 'For'}>
                <FacetOption type="radio" name="shf-gender" checked={gender === 'all'} onChange={() => setGender('all')} label={isAr ? 'الكل' : 'Everyone'} count="" />
                {facets.genders.map((g) => (
                  <FacetOption key={g.slug} type="radio" name="shf-gender" checked={gender === g.slug} onChange={() => setGender(g.slug)} label={T(g)} count={g.count} />
                ))}
              </FacetGroup>
            )}

            {facets.sizes.length > 0 && (
              <FacetGroup title={isAr ? 'الحجم' : 'Size'}>
                {facets.sizes.map((s) => (
                  <FacetOption key={s.slug} checked={sizes.includes(s.slug)} onChange={() => setSizes((v) => toggle(v, s.slug))} label={T(s)} count={s.count} />
                ))}
              </FacetGroup>
            )}

            {facets.prices.length > 1 && (
              <FacetGroup title={isAr ? 'السعر' : 'Price'}>
                {facets.prices.map((b) => (
                  <FacetOption key={b.slug} checked={prices.includes(b.slug)} onChange={() => setPrices((v) => toggle(v, b.slug))} label={T(b)} count={b.count} />
                ))}
              </FacetGroup>
            )}

            <FacetGroup title={isAr ? 'التوفر' : 'Availability'}>
              <FacetOption checked={stockOnly} onChange={() => setStockOnly((v) => !v)} label={isAr ? 'المتوفر فقط' : 'In stock only'} count={facets.stockCount} />
            </FacetGroup>
          </div>
          <div className="shf-foot">
            <button type="button" className="btn btn-line" onClick={clearDrawer} disabled={!chips.length}>{isAr ? 'مسح الكل' : 'Clear all'}</button>
            <button type="button" className="btn" onClick={() => setOpen(false)}>{isAr ? `عرض ${pieces(n)}` : `Show ${pieces(n)}`}</button>
          </div>
        </aside>
      </div>

      <section className="sh-grid-sec">
        <div className="sh-container">
          {n === 0 ? (
            <div className="sh-empty-state">
              <h2 className="sh-empty-title">{isAr ? 'لم نجد أي قطع مطابقة لاختياراتك' : 'No pieces match your selection'}</h2>
              <p className="sh-empty-desc">{isAr ? 'جرّب إزالة بعض الفلاتر للاطلاع على المجموعة الكاملة.' : 'Try removing a filter or two to see more of the collection.'}</p>
              <button type="button" onClick={clearAll} className="btn btn-dark">{isAr ? 'عرض الكتالوج كاملاً' : 'View the full catalogue'}</button>
            </div>
          ) : (
            <div className="sh-grid">
              {list.map((prod) => <ShopProductCard key={prod.id || prod.slug} product={prod} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
