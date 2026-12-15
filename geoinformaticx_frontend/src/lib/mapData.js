// District list + helpers, ported from the website's map.jsx
export const districts = [
  {
    name: "Darjeeling",
    specialty: "Darjeeling Tea",
    emoji: "🍵",
    color: "#2d6a4f",
    center: { lat: 26.8533, lng: 88.2629 },
  },
  {
    name: "Jalpaiguri",
    specialty: "Tea Gardens",
    emoji: "🍃",
    color: "#388e3c",
    center: { lat: 26.6814, lng: 88.7609 },
  },
  {
    name: "Alipurduar",
    specialty: "Dooars Tea & Forests",
    emoji: "🌲",
    color: "#1b5e20",
    center: { lat: 26.6306, lng: 89.4568 },
  },
  {
    name: "Cooch Behar",
    specialty: "Sitalpati Cane Mats",
    emoji: "🎋",
    color: "#6d4c41",
    center: { lat: 26.2918, lng: 89.3459 },
  },
  {
    name: "Kalimpong",
    specialty: "Handmade Cheese & Orchids",
    emoji: "🧀",
    color: "#ffb300",
    center: { lat: 27.0333, lng: 88.6289 },
  },
  {
    name: "Uttar Dinajpur",
    specialty: "Litchi & Mangoes",
    emoji: "🍈",
    color: "#7cb342",
    center: { lat: 25.8885, lng: 88.1572 },
  },
  {
    name: "Dakshin Dinajpur",
    specialty: "Tulaipanji Rice",
    emoji: "🌾",
    color: "#9e9d24",
    center: { lat: 25.3672, lng: 88.575 },
  },
  {
    name: "Malda",
    specialty: "Malda Mangoes",
    emoji: "🥭",
    color: "#f57f17",
    center: { lat: 25.1421, lng: 88.0886 },
  },
  {
    name: "Murshidabad",
    specialty: "Murshidabad Silk",
    emoji: "🧵",
    color: "#4a90d9",
    center: { lat: 24.1708, lng: 88.2288 },
  },
  {
    name: "Birbhum",
    specialty: "Nakshi Kantha & Leatherwork",
    emoji: "🪡",
    color: "#8d6e63",
    center: { lat: 23.9546, lng: 87.6633 },
  },
  {
    name: "Nadia",
    specialty: "Shantipur Handloom",
    emoji: "🧶",
    color: "#e07b2a",
    center: { lat: 23.4787, lng: 88.5167 },
  },
  {
    name: "Purba Bardhaman",
    specialty: "Sitabhog & Mihidana Sweets",
    emoji: "🍬",
    color: "#d81b60",
    center: { lat: 23.3598, lng: 87.9472 },
  },
  {
    name: "Paschim Bardhaman",
    specialty: "Steel & Coal Industry",
    emoji: "🏭",
    color: "#546e7a",
    center: { lat: 23.6614, lng: 87.1602 },
  },
  {
    name: "Purulia",
    specialty: "Chhau Mask & Dance",
    emoji: "🎭",
    color: "#6a1b9a",
    center: { lat: 23.2772, lng: 86.4214 },
  },
  {
    name: "Bankura",
    specialty: "Dokra & Terracotta Craft",
    emoji: "🏺",
    color: "#8e44ad",
    center: { lat: 23.1392, lng: 87.1359 },
  },
  {
    name: "Jhargram",
    specialty: "Tribal Sal-leaf Crafts",
    emoji: "🍂",
    color: "#33691e",
    center: { lat: 22.363, lng: 86.9558 },
  },
  {
    name: "Paschim Medinipur",
    specialty: "Patachitra Scroll Art",
    emoji: "🎨",
    color: "#c2185b",
    center: { lat: 22.4392, lng: 87.4173 },
  },
  {
    name: "Purba Medinipur",
    specialty: "Madur Mat Weaving",
    emoji: "🧺",
    color: "#00838f",
    center: { lat: 22.0086, lng: 87.7502 },
  },
  {
    name: "Hooghly",
    specialty: "Dhaniakhali Handloom",
    emoji: "🧵",
    color: "#ef6c00",
    center: { lat: 22.8836, lng: 88.0725 },
  },
  {
    name: "Howrah",
    specialty: "Foundry & Metal Casting",
    emoji: "⚙️",
    color: "#37474f",
    center: { lat: 22.5238, lng: 88.0637 },
  },
  {
    name: "North 24 Parganas",
    specialty: "Leather Industry",
    emoji: "👜",
    color: "#5d4037",
    center: { lat: 22.727, lng: 88.7305 },
  },
  {
    name: "South 24 Parganas",
    specialty: "Joynagarer Moa",
    emoji: "🍬",
    color: "#d84315",
    center: { lat: 22.1667, lng: 88.4167 },
  },
  {
    name: "Kolkata",
    specialty: "Rosogolla & Sweets",
    emoji: "🍥",
    color: "#c62828",
    center: { lat: 22.5585, lng: 88.3438 },
  },
];

// Below this longitude span (in degrees) we show seller pins instead of districts
export const SELLER_LEVEL_DELTA = 1.1;

export const INITIAL_REGION = {
  latitude: 24.0,
  longitude: 87.9,
  latitudeDelta: 5.5,
  longitudeDelta: 4.5,
};

// Seller `location` is free text, so match it loosely against the district names
export function resolveDistrict(locationText) {
  if (!locationText) return null;
  const normalized = locationText.trim().toLowerCase();
  return (
    districts.find(
      (d) =>
        normalized.includes(d.name.toLowerCase()) ||
        d.name.toLowerCase().includes(normalized),
    ) || null
  );
}

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function districtForSeller(seller) {
  const byText = resolveDistrict(seller.location);
  if (byText) return byText.name;

  const lat = Number(seller.latitude);
  const lng = Number(seller.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  let best = null;
  let bestKm = Infinity;
  districts.forEach((d) => {
    const km = haversineKm({ lat, lng }, d.center);
    if (km < bestKm) {
      bestKm = km;
      best = d;
    }
  });
  return best ? best.name : null;
}
