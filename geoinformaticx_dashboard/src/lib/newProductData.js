export const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "",
  sellerId: "",
  description: "",
  price: "",
  stock: "",
  lowStockThreshold: "",
  status: "Active",
  productType: "Regular",
  brand: "",
  weight: "",
  length: "",
  width: "",
  height: "",
  unit: "",
  shelfLife: "",
  prepTime: "",
  returnConsent: false,
};

let draftCounter = 0;
export const makeDraft = (overrides = {}) => ({
  key: `draft-${++draftCounter}`,
  form: { ...EMPTY_FORM, ...overrides },
  tags: [],
  images: [],
  sellerConsent: false,
});

export const STANDARD_MIN_IMAGES = 3;
export const STANDARD_MAX_IMAGES = 5;
export const FRESH_MIN_IMAGES = 1;
export const FRESH_MAX_IMAGES = 3;

export const generateSku = () =>
  `PRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

// Same rules as the website's validateForm.
export function validateForm(
  f,
  images,
  consent,
  { fresh, isVendor, isSeller },
) {
  const MIN_IMAGES = fresh ? FRESH_MIN_IMAGES : STANDARD_MIN_IMAGES;
  const e = {};
  if (images.length < MIN_IMAGES)
    e.images = `Add at least ${MIN_IMAGES} image${MIN_IMAGES > 1 ? "s" : ""} (${images.length} added so far).`;
  if (fresh) {
    if (!f.unit.trim()) e.unit = "Pack size / unit is required (e.g. 500 g).";
    if (!isVendor) {
      const prep = Number(f.prepTime);
      if (!f.prepTime || prep < 1 || prep > 5)
        e.prepTime = "Enter a packing time between 1 and 5 minutes.";
    }
    if (!consent)
      e.consent = "Please confirm you can deliver within 10 minutes.";
  }
  if (isSeller && !f.returnConsent)
    e.returnConsent = "Please confirm the 7-day return/replacement policy.";
  if (!f.name.trim()) e.name = "Product name is required.";
  if (!isVendor && !f.sku.trim()) e.sku = "SKU is required.";
  if (!f.category) e.category = "Category is required.";
  if (!f.sellerId) e.sellerId = "Seller is required.";
  if (!f.description.trim()) e.description = "Description is required.";
  if (!f.price || Number(f.price) <= 0) e.price = "Enter a valid price.";
  if (!isVendor && (f.stock === "" || Number(f.stock) < 0))
    e.stock = "Enter a valid stock quantity.";
  if (
    !isVendor &&
    (f.lowStockThreshold === "" || Number(f.lowStockThreshold) < 0)
  )
    e.lowStockThreshold = "Enter a valid low stock threshold.";
  return e;
}

// Same payload the website sends to POST /products.
export const buildPayload = (
  draft,
  imageUrls,
  { fresh, isVendor, isSeller },
) => ({
  name: draft.form.name.trim(),
  ...(!isVendor && { sku: draft.form.sku.trim() }),
  category: draft.form.category,
  seller_id: draft.form.sellerId,
  description: draft.form.description.trim(),
  price: Number(draft.form.price),
  ...(!isVendor && { stock: Number(draft.form.stock) }),
  ...(!isVendor && {
    low_stock_threshold: Number(draft.form.lowStockThreshold),
  }),
  status: draft.form.status,
  product_type: fresh ? "Regular" : draft.form.productType,
  delivery_type: fresh ? "Fresh" : "Standard",
  ...(fresh && {
    unit: draft.form.unit.trim(),
    shelf_life: draft.form.shelfLife.trim(),
    ...(!isVendor && { prep_time_minutes: Number(draft.form.prepTime) }),
  }),
  image_url: imageUrls[0] || "",
  gallery_urls: imageUrls.join(","),
  brand: draft.form.brand.trim(),
  tags: draft.tags.join(","),
  seller_consent: draft.sellerConsent,
  return_replace_accepted: isSeller && !!draft.form.returnConsent,
  return_replace_days: 7,
  weight: draft.form.weight ? Number(draft.form.weight) : null,
  dimensions: {
    length: draft.form.length ? Number(draft.form.length) : null,
    width: draft.form.width ? Number(draft.form.width) : null,
    height: draft.form.height ? Number(draft.form.height) : null,
  },
});
