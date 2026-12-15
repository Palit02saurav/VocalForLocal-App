const ORDERS_SUB = [
  { label: "All Orders", path: "/orders" },
  { label: "Pending", path: "/orders?status=pending", hideFor: "service" },
  { label: "Shipped", path: "/orders?status=shipped", hideFor: "service" },
  { label: "Delivered", path: "/orders?status=delivered" },
  { label: "Cancelled", path: "/orders?status=cancelled", hideFor: "service" },
  { label: "Returns", path: "/returns?type=return", hideFor: "service" },
  { label: "Refunds", path: "/returns?type=refund", hideFor: "service" },
  { label: "Replaced", path: "/returns?type=replace", hideFor: "service" },
];

const ADMIN = [
  { label: "Dashboard", icon: "grid-outline", path: "/" },
  {
    label: "Orders",
    icon: "receipt-outline",
    path: "/orders",
    submenu: ORDERS_SUB,
  },
  {
    label: "Products",
    icon: "bag-handle-outline",
    path: "/products",
    submenu: [
      { label: "All Products", path: "/products" },
      { label: "Add New Product", path: "/products/new" },
      { label: "Product Requests", path: "/products/requests" },
      { label: "Product Edit Requests", path: "/products/edit-requests" },
      { label: "Regional Famous Products", path: "/products/regional" },
      {
        label: "Regional Famous Products Requests",
        path: "/products/regional-requests",
      },
    ],
  },
  {
    label: "Services",
    icon: "construct-outline",
    path: "/services",
    submenu: [
      { label: "All Services", path: "/services" },
      { label: "Add New Service", path: "/services/new" },
      { label: "Service Requests", path: "/services/requests" },
    ],
  },
  {
    label: "Categories",
    icon: "albums-outline",
    path: "/categories",
    submenu: [
      { label: "All Product Categories", path: "/categories" },
      { label: "Add New Category", path: "/categories/new" },
      { label: "All Service Categories", path: "/categories/services" },
      { label: "Add New Service Category", path: "/categories/new-service" },
      { label: "Fresh Delivery Categories", path: "/categories/fresh" },
      { label: "Add Fresh Delivery Category", path: "/categories/new-fresh" },
    ],
  },
  {
    label: "Sellers",
    icon: "storefront-outline",
    path: "/sellers",
    submenu: [
      { label: "All Sellers", path: "/sellers" },
      { label: "Seller Requests", path: "/sellers/requests" },
      { label: "All Street Vendors", path: "/vendors" },
      { label: "Street Vendor Requests", path: "/vendors/requests" },
    ],
  },
  { label: "Users / Customers", icon: "people-outline", path: "/users" },
  { label: "Reviews & Ratings", icon: "star-outline", path: "/reviews" },
  { label: "Coupons & Offers", icon: "pricetag-outline", path: "/coupons" },
  {
    label: "Banners",
    icon: "image-outline",
    path: "/banners",
    submenu: [
      { label: "All Banners", path: "/banners" },
      { label: "Add New Banner", path: "/banners/new" },
      { label: "Banner Requests", path: "/banners/requests" },
    ],
  },
  { label: "Map", icon: "map-outline", path: "/map" },
  {
    label: "Payments & Earnings",
    icon: "wallet-outline",
    path: "/payments",
    submenu: [
      { label: "All Sellers Bank Accounts", path: "/payments/sellers" },
      {
        label: "All Service Providers Bank Accounts",
        path: "/payments/service-providers",
      },
      { label: "All Street Vendors Bank Accounts", path: "/payments/vendors" },
      { label: "Seller Payout Requests", path: "/payments/seller-requests" },
      {
        label: "Service Provider Payout Requests",
        path: "/payments/service-provider-requests",
      },
      {
        label: "Street Vendor Payout Requests",
        path: "/payments/vendor-requests",
      },
      { label: "Monthly Sales & Commission", path: "/payments/monthly-sales" },
    ],
  },
];

const BANNERS_SELLER = {
  label: "Banners",
  icon: "image-outline",
  path: "/banners",
  submenu: [
    { label: "All Banners", path: "/banners" },
    { label: "Add New Banner", path: "/banners/new" },
  ],
};

const SELLER = [
  { label: "Dashboard", icon: "grid-outline", path: "/" },
  {
    label: "Orders",
    icon: "receipt-outline",
    path: "/orders",
    submenu: ORDERS_SUB,
  },
  {
    label: "Products",
    icon: "bag-handle-outline",
    path: "/products",
    hideFor: "service",
    submenu: [
      { label: "All Products", path: "/products" },
      { label: "Add New Product", path: "/products/new" },
      { label: "In Progress", path: "/products/in-progress" },
      { label: "Regional Specialty", path: "/regional-specialty" },
    ],
  },
  {
    label: "Services",
    icon: "construct-outline",
    path: "/services",
    hideFor: "product",
    submenu: [
      { label: "All Services", path: "/services" },
      { label: "Add New Service", path: "/services/new" },
    ],
  },
  { label: "My Store", icon: "storefront-outline", path: "/store" },
  { label: "Reviews & Ratings", icon: "star-outline", path: "/reviews" },
  BANNERS_SELLER,
  { label: "Coupons & Offers", icon: "pricetag-outline", path: "/coupons" },
  { label: "Payouts & Earnings", icon: "wallet-outline", path: "/payouts" },
];

const VENDOR = [
  { label: "Dashboard", icon: "grid-outline", path: "/" },
  {
    label: "Orders",
    icon: "receipt-outline",
    path: "/orders",
    submenu: ORDERS_SUB.map(({ hideFor, ...s }) => s),
  },
  {
    label: "Fresh Delivery",
    icon: "flash-outline",
    path: "/fresh-delivery",
    submenu: [
      { label: "All Fresh Products", path: "/fresh-delivery" },
      { label: "Add Fresh Product", path: "/fresh-delivery/new" },
    ],
  },
  { label: "My Store", icon: "storefront-outline", path: "/store" },
  { label: "Reviews & Ratings", icon: "star-outline", path: "/reviews" },
  BANNERS_SELLER,
  { label: "Payouts & Earnings", icon: "wallet-outline", path: "/payouts" },
];

const prune = (items, sellerType) =>
  items
    .filter((i) => i.hideFor !== sellerType)
    .map((i) =>
      i.submenu
        ? { ...i, submenu: i.submenu.filter((s) => s.hideFor !== sellerType) }
        : i,
    );

export const getMenu = (user) => {
  if (user?.role === "SUPER_ADMIN") return ADMIN;
  if (user?.role === "VENDOR") return VENDOR;
  return prune(SELLER, user?.seller_type);
};
