import type {
  AddOnGroup,
  MenuCategory,
  MenuItem,
  OpeningHours,
  PromoBanner,
  RatingReview,
  Restaurant,
  RestaurantOffer,
  UserProfile,
  VariantGroup,
} from "@/src/types/models";

const defaultOpeningHours = {
  monday: { isOpen: true, open: "09:00", close: "23:00" },
  tuesday: { isOpen: true, open: "09:00", close: "23:00" },
  wednesday: { isOpen: true, open: "09:00", close: "23:00" },
  thursday: { isOpen: true, open: "09:00", close: "23:00" },
  friday: { isOpen: true, open: "10:30", close: "23:59" },
  saturday: { isOpen: true, open: "10:30", close: "23:59" },
  sunday: { isOpen: false, open: "09:00", close: "22:30" },
} as const;

type RestaurantSeed = Omit<Restaurant, "isOpen" | "ratingAverage" | "ratingCount"> & {
  forceClosed?: boolean;
  ratingSummary?: {
    average: number;
    count: number;
  };
};

function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  return hours * 60 + minutes;
}

function getRestaurantOpenState(
  openingHours: OpeningHours,
  referenceDate: Date,
  forceClosed = false,
) {
  if (forceClosed) {
    return false;
  }

  const weekdayOrder = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ] as const;
  const schedule = openingHours[weekdayOrder[referenceDate.getDay()]];

  if (!schedule?.isOpen) {
    return false;
  }

  const currentMinutes =
    referenceDate.getHours() * 60 + referenceDate.getMinutes();
  const openingMinutes = timeToMinutes(schedule.open);
  const closingMinutes = timeToMinutes(schedule.close);

  if (closingMinutes <= openingMinutes) {
    return (
      currentMinutes >= openingMinutes || currentMinutes <= closingMinutes
    );
  }

  return currentMinutes >= openingMinutes && currentMinutes <= closingMinutes;
}

function summarizeRatings(
  restaurantId: string,
  fallback?: RestaurantSeed["ratingSummary"],
) {
  const restaurantRatings = ratings.filter(
    (rating) => rating.restaurantId === restaurantId && rating.isVisible,
  );

  if (!restaurantRatings.length) {
    return fallback ?? { average: 0, count: 0 };
  }

  if (fallback && fallback.count >= restaurantRatings.length) {
    return fallback;
  }

  const totalScore = restaurantRatings.reduce(
    (sum, rating) => sum + rating.score,
    0,
  );

  return {
    average: totalScore / restaurantRatings.length,
    count: restaurantRatings.length,
  };
}

export const cuisineHighlights = [
  "All",
  "Burgers",
  "Bangla",
  "Biryani",
  "Healthy",
  "Desserts",
  "Coffee",
];

export const promoBanners: PromoBanner[] = [
  {
    id: "banner-flash-deal",
    title: "Flash lunch rush",
    subtitle: "Auto apply Tk 50 off when your cart crosses Tk 400.",
    label: "Threshold deal",
    primaryColor: "#FF7F50",
    secondaryColor: "#FFD166",
  },
  {
    id: "banner-bkash",
    title: "bKash glow-up",
    subtitle: "Pay with bKash and keep checkout quick, familiar, and trusted.",
    label: "Payment ready",
    primaryColor: "#F95D9B",
    secondaryColor: "#FFB3C7",
  },
  {
    id: "banner-night-bites",
    title: "Late-night mood",
    subtitle: "Open-now restaurants sorted for fast cravings after dark.",
    label: "Open now",
    primaryColor: "#5D8BFF",
    secondaryColor: "#79D5F6",
  },
];

export const offers: RestaurantOffer[] = [
  {
    id: "offer-burger-50",
    scope: "restaurant",
    applicationMode: "auto",
    restaurantId: "restaurant-burger-lab",
    title: "Tk 50 off above Tk 400",
    subtitle: "Automatically applied once per order. One voucher at a time.",
    discountType: "flat",
    discountValue: 50,
    minOrderAmount: 400,
    thresholdAmount: 400,
    isActive: true,
    stackable: false,
    analytics: {
      usageCount: 189,
      totalDiscountAmount: 9450,
    },
  },
  {
    id: "offer-burger-100",
    scope: "restaurant",
    applicationMode: "code",
    restaurantId: "restaurant-burger-lab",
    title: "LAB100 after Tk 800",
    subtitle: "Use LAB100 once your burger cart crosses Tk 800.",
    discountType: "flat",
    discountValue: 100,
    minOrderAmount: 800,
    thresholdAmount: 800,
    code: "LAB100",
    isActive: true,
    stackable: false,
    analytics: {
      usageCount: 42,
      totalDiscountAmount: 4200,
    },
  },
  {
    id: "offer-bowl-free-delivery",
    scope: "restaurant",
    applicationMode: "code",
    restaurantId: "restaurant-green-bowl",
    title: "GREENDEL free delivery",
    subtitle: "Use the code after your cart crosses Tk 299.",
    discountType: "free_delivery",
    discountValue: 39,
    minOrderAmount: 299,
    thresholdAmount: 299,
    code: "GREENDEL",
    isActive: true,
    stackable: false,
    analytics: {
      usageCount: 108,
      totalDiscountAmount: 4212,
    },
  },
  {
    id: "offer-kacchi-15",
    scope: "restaurant",
    applicationMode: "code",
    restaurantId: "restaurant-kacchi-club",
    title: "KACCHI15 weekend glow",
    subtitle: "Use the code above Tk 499 for 15% off, capped cleanly.",
    discountType: "percentage",
    discountValue: 15,
    minOrderAmount: 499,
    thresholdAmount: 499,
    maxDiscount: 120,
    code: "KACCHI15",
    isActive: true,
    stackable: false,
    analytics: {
      usageCount: 67,
      totalDiscountAmount: 5360,
    },
  },
];
const restaurantSeeds: RestaurantSeed[] = [
  {
    id: "restaurant-burger-lab",
    name: "Burger Lab Dhaka",
    slug: "burger-lab-dhaka",
    logo: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=240&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80",
    description: "Loaded burgers, crispy sides, and seriously photogenic sauces.",
    cuisines: ["Burgers", "Coffee"],
    priceStartsFrom: 149,
    deliveryFee: 39,
    minimumOrder: 149,
    estimatedDeliveryTimeMinutes: 26,
    openingHours: defaultOpeningHours,
    address: "Road 11, Dhanmondi, Dhaka",
    serviceAreas: ["Dhanmondi", "Lalmatia", "New Market"],
    location: {
      latitude: 23.7465,
      longitude: 90.376,
    },
    tags: ["Loaded", "Smash burgers", "Hot deals"],
    isFeatured: true,
    featuredPriority: 1,
    activeOfferIds: ["offer-burger-50", "offer-burger-100"],
    ratingSummary: {
      average: 4.8,
      count: 1240,
    },
  },
  {
    id: "restaurant-green-bowl",
    name: "Green Bowl Studio",
    slug: "green-bowl-studio",
    logo: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=240&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80",
    description: "Fresh bowls, wraps, and smoothies for light but filling meals.",
    cuisines: ["Healthy", "Desserts"],
    priceStartsFrom: 179,
    deliveryFee: 29,
    minimumOrder: 179,
    estimatedDeliveryTimeMinutes: 22,
    openingHours: defaultOpeningHours,
    address: "Banani 11, Dhaka",
    serviceAreas: ["Banani", "Gulshan", "Mohakhali"],
    location: {
      latitude: 23.7936,
      longitude: 90.4066,
    },
    tags: ["Healthy", "Protein bowls", "Fresh juice"],
    isFeatured: true,
    featuredPriority: 2,
    activeOfferIds: ["offer-bowl-free-delivery"],
    ratingSummary: {
      average: 4.7,
      count: 860,
    },
  },
  {
    id: "restaurant-kacchi-club",
    name: "Kacchi Club Premium",
    slug: "kacchi-club-premium",
    logo: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=240&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=1200&q=80",
    description: "Comfort biryani, rich kacchi, and family-size platters for sharing.",
    cuisines: ["Bangla", "Biryani"],
    priceStartsFrom: 189,
    deliveryFee: 49,
    minimumOrder: 189,
    estimatedDeliveryTimeMinutes: 31,
    openingHours: {
      ...defaultOpeningHours,
      friday: { isOpen: true, open: "11:30", close: "23:59" },
    },
    address: "Mirpur 10, Dhaka",
    serviceAreas: ["Mirpur 10", "Shewrapara", "Kazipara"],
    location: {
      latitude: 23.8067,
      longitude: 90.3687,
    },
    tags: ["Kacchi", "Party platter", "Rich flavor"],
    isFeatured: false,
    featuredPriority: 5,
    activeOfferIds: ["offer-kacchi-15"],
    ratingSummary: {
      average: 4.6,
      count: 2022,
    },
  },
  {
    id: "restaurant-mellow-desserts",
    name: "Mellow Desserts & Coffee",
    slug: "mellow-desserts-and-coffee",
    logo: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=240&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=1200&q=80",
    description: "Soft cakes, chilled drinks, and cute late-night sweet boxes.",
    cuisines: ["Desserts", "Coffee"],
    priceStartsFrom: 119,
    deliveryFee: 25,
    minimumOrder: 119,
    estimatedDeliveryTimeMinutes: 18,
    openingHours: defaultOpeningHours,
    address: "Bashundhara R/A, Dhaka",
    serviceAreas: ["Bashundhara", "Baridhara", "Kuril"],
    location: {
      latitude: 23.8151,
      longitude: 90.4255,
    },
    tags: ["Cheesecake", "Coffee", "Cute boxes"],
    isFeatured: false,
    featuredPriority: 6,
    activeOfferIds: [],
    forceClosed: true,
    ratingSummary: {
      average: 4.9,
      count: 512,
    },
  },
];

export const menuCategories: MenuCategory[] = [
  {
    id: "category-burgers",
    restaurantId: "restaurant-burger-lab",
    name: "Signature Burgers",
    description: "House favorites with sauces that people come back for.",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "category-burger-sides",
    restaurantId: "restaurant-burger-lab",
    name: "Sides & Fries",
    description: "Crunchy extras for a fuller bite.",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "category-burger-shakes",
    restaurantId: "restaurant-burger-lab",
    name: "Shakes & Coolers",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "category-bowls",
    restaurantId: "restaurant-green-bowl",
    name: "Protein Bowls",
    description: "Balanced bowls for quick but filling meals.",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "category-bowl-wraps",
    restaurantId: "restaurant-green-bowl",
    name: "Wraps & Toasties",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "category-bowl-smoothies",
    restaurantId: "restaurant-green-bowl",
    name: "Smoothies",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "category-biryani",
    restaurantId: "restaurant-kacchi-club",
    name: "Kacchi & Biryani",
    description: "Rich crowd-pleasers with full spice energy.",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "category-kacchi-platter",
    restaurantId: "restaurant-kacchi-club",
    name: "Family Platters",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "category-mellow-cakes",
    restaurantId: "restaurant-mellow-desserts",
    name: "Cheesecakes",
    description: "Cute slices, soft textures, and late-night comfort.",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "category-mellow-drinks",
    restaurantId: "restaurant-mellow-desserts",
    name: "Coffee & Sips",
    sortOrder: 2,
    isActive: true,
  },
];

export const addOnGroups: AddOnGroup[] = [
  {
    id: "addon-burger-bun",
    restaurantId: "restaurant-burger-lab",
    name: "Choose your bun",
    selectionType: "single",
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: "bun-classic", name: "Classic potato bun", price: 0, isAvailable: true },
      { id: "bun-brioche", name: "Buttery brioche bun", price: 20, isAvailable: true },
      { id: "bun-lettuce", name: "Lettuce wrap", price: 10, isAvailable: true },
    ],
  },
  {
    id: "addon-burger-lab-extras",
    restaurantId: "restaurant-burger-lab",
    name: "Burger extras",
    selectionType: "multiple",
    isRequired: false,
    minSelect: 0,
    maxSelect: 3,
    options: [
      { id: "extra-cheese", name: "Extra cheese", price: 30, isAvailable: true },
      { id: "extra-patty", name: "Extra patty", price: 95, isAvailable: true },
      { id: "extra-sauce", name: "House sauce", price: 20, isAvailable: true },
    ],
  },
  {
    id: "addon-bowl-base",
    restaurantId: "restaurant-green-bowl",
    name: "Pick your base",
    selectionType: "single",
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: "base-brown-rice", name: "Brown rice", price: 0, isAvailable: true },
      { id: "base-quinoa", name: "Quinoa", price: 40, isAvailable: true },
      { id: "base-lettuce", name: "Lettuce base", price: 0, isAvailable: true },
    ],
  },
  {
    id: "addon-bowl-protein",
    restaurantId: "restaurant-green-bowl",
    name: "Protein boost",
    selectionType: "single",
    isRequired: false,
    minSelect: 0,
    maxSelect: 1,
    options: [
      { id: "protein-chicken", name: "Grilled chicken", price: 60, isAvailable: true },
      { id: "protein-tofu", name: "Tofu", price: 40, isAvailable: true },
    ],
  },
];

export const variantGroups: VariantGroup[] = [
  {
    id: "variant-burger-size",
    restaurantId: "restaurant-burger-lab",
    name: "Size",
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: "burger-size-regular", name: "Regular", priceDelta: 0, isAvailable: true },
      { id: "burger-size-large", name: "Large", priceDelta: 90, isAvailable: true },
    ],
  },
  {
    id: "variant-bowl-size",
    restaurantId: "restaurant-green-bowl",
    name: "Portion",
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: "bowl-size-regular", name: "Regular", priceDelta: 0, isAvailable: true },
      { id: "bowl-size-power", name: "Power size", priceDelta: 80, isAvailable: true },
    ],
  },
];

export const menuItems: MenuItem[] = [
  {
    id: "item-lab-smash",
    restaurantId: "restaurant-burger-lab",
    categoryId: "category-burgers",
    name: "Double Smash Lab",
    description: "Two smashed patties, crispy onions, pickles, and lab sauce.",
    image:
      "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80",
    basePrice: 329,
    discountedPrice: 299,
    isPopular: true,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 16,
    tagIds: ["best-seller"],
    addOnGroupIds: ["addon-burger-bun", "addon-burger-lab-extras"],
    variantGroupIds: ["variant-burger-size"],
  },
  {
    id: "item-lab-firebird",
    restaurantId: "restaurant-burger-lab",
    categoryId: "category-burgers",
    name: "Firebird Crunch",
    description: "Crispy chicken, spicy mayo, pickled slaw, and soft potato bun.",
    image:
      "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=1200&q=80",
    basePrice: 279,
    isPopular: true,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 14,
    tagIds: ["spicy"],
    addOnGroupIds: ["addon-burger-bun", "addon-burger-lab-extras"],
    variantGroupIds: ["variant-burger-size"],
  },
  {
    id: "item-lab-loaded-fries",
    restaurantId: "restaurant-burger-lab",
    categoryId: "category-burger-sides",
    name: "Loaded Lab Fries",
    description: "Seasoned fries, cheese sauce, jalapeno, and house drizzle.",
    image:
      "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=1200&q=80",
    basePrice: 189,
    isPopular: true,
    isVeg: true,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 10,
    tagIds: ["shareable"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-lab-cooler",
    restaurantId: "restaurant-burger-lab",
    categoryId: "category-burger-shakes",
    name: "Pink Lemon Cooler",
    description: "Bright citrus drink with mint and a playful sweet finish.",
    image:
      "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=1200&q=80",
    basePrice: 129,
    isVeg: true,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 6,
    tagIds: ["refreshing"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-green-protein-bowl",
    restaurantId: "restaurant-green-bowl",
    categoryId: "category-bowls",
    name: "Green Protein Bowl",
    description: "Brown rice, grilled greens, corn salsa, and sesame dressing.",
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80",
    basePrice: 289,
    isPopular: true,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 14,
    tagIds: ["healthy"],
    addOnGroupIds: ["addon-bowl-base", "addon-bowl-protein"],
    variantGroupIds: ["variant-bowl-size"],
  },
  {
    id: "item-green-avocado-wrap",
    restaurantId: "restaurant-green-bowl",
    categoryId: "category-bowl-wraps",
    name: "Avocado Crunch Wrap",
    description: "Lettuce, avocado mash, grilled chicken, and tangy herb yogurt.",
    image:
      "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=1200&q=80",
    basePrice: 249,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 12,
    tagIds: ["light"],
    addOnGroupIds: ["addon-bowl-protein"],
    variantGroupIds: [],
  },
  {
    id: "item-green-berry",
    restaurantId: "restaurant-green-bowl",
    categoryId: "category-bowl-smoothies",
    name: "Berry Match Smoothie",
    description: "Berry blend with yogurt, chia, and a mellow energy kick.",
    image:
      "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=1200&q=80",
    basePrice: 199,
    discountedPrice: 179,
    isPopular: true,
    isVeg: true,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 8,
    tagIds: ["healthy"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-kacchi-single",
    restaurantId: "restaurant-kacchi-club",
    categoryId: "category-biryani",
    name: "Premium Kacchi Single",
    description: "Aromatic basmati rice with soft mutton and signature potatoes.",
    image:
      "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=1200&q=80",
    basePrice: 349,
    isPopular: true,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 20,
    tagIds: ["comfort-food"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-kacchi-tehari",
    restaurantId: "restaurant-kacchi-club",
    categoryId: "category-biryani",
    name: "Beef Tehari Bowl",
    description: "Spiced beef tehari with soft potato and bright borhani-style aroma.",
    image:
      "https://images.unsplash.com/photo-1701579231349-d7459c3efb43?auto=format&fit=crop&w=1200&q=80",
    basePrice: 289,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 18,
    tagIds: ["comfort-food"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-kacchi-family",
    restaurantId: "restaurant-kacchi-club",
    categoryId: "category-kacchi-platter",
    name: "Family Kacchi Platter",
    description: "Generous platter for 3 to 4 with mutton, egg, salad, and borhani.",
    image:
      "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=1200&q=80",
    basePrice: 1199,
    discountedPrice: 1099,
    isPopular: true,
    isVeg: false,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 28,
    tagIds: ["shareable"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-mellow-cheesecake",
    restaurantId: "restaurant-mellow-desserts",
    categoryId: "category-mellow-cakes",
    name: "Strawberry Cloud Cheesecake",
    description: "Soft cheesecake slice with berry glaze and extra cute presentation.",
    image:
      "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1200&q=80",
    basePrice: 219,
    isPopular: true,
    isVeg: true,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 8,
    tagIds: ["best-seller"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
  {
    id: "item-mellow-latte",
    restaurantId: "restaurant-mellow-desserts",
    categoryId: "category-mellow-drinks",
    name: "Vanilla Iced Latte",
    description: "Smooth cold latte with vanilla foam and soft sweetness.",
    image:
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=1200&q=80",
    basePrice: 169,
    isVeg: true,
    isHalal: true,
    isAvailable: true,
    preparationTimeMinutes: 7,
    tagIds: ["coffee"],
    addOnGroupIds: [],
    variantGroupIds: [],
  },
];

export const ratings: RatingReview[] = [
  {
    id: "review-1",
    orderId: "order-9001",
    restaurantId: "restaurant-burger-lab",
    userId: "user-demo",
    score: 5,
    reviewText: "Bun stayed soft, fries stayed crispy, and delivery was surprisingly quick.",
    createdAt: "2026-03-31T16:12:00.000Z",
    isVisible: true,
    isReported: false,
  },
  {
    id: "review-1b",
    orderId: "order-9003",
    restaurantId: "restaurant-burger-lab",
    userId: "user-demo",
    score: 5,
    reviewText: "The burger looked exactly like the photos and the sauces still felt fresh.",
    createdAt: "2026-04-01T19:28:00.000Z",
    isVisible: true,
    isReported: false,
  },
  {
    id: "review-1c",
    orderId: "order-9004",
    restaurantId: "restaurant-burger-lab",
    userId: "user-demo",
    score: 4,
    reviewText: "Fries were seasoned well and the order arrived warm enough for a proper bite.",
    createdAt: "2026-04-02T14:10:00.000Z",
    isVisible: true,
    isReported: false,
  },
  {
    id: "review-1d",
    orderId: "order-9005",
    restaurantId: "restaurant-burger-lab",
    userId: "user-demo",
    score: 5,
    reviewText: "Quick delivery, neat packaging, and the smash burger still felt juicy.",
    createdAt: "2026-04-03T21:05:00.000Z",
    isVisible: true,
    isReported: false,
  },
  {
    id: "review-2",
    orderId: "order-9002",
    restaurantId: "restaurant-green-bowl",
    userId: "user-demo",
    score: 4,
    reviewText: "Fresh ingredients and clean packaging. Portion felt balanced too.",
    createdAt: "2026-04-01T12:44:00.000Z",
    isVisible: true,
    isReported: false,
  },
  {
    id: "review-3",
    orderId: "order-9006",
    restaurantId: "restaurant-kacchi-club",
    userId: "user-demo",
    score: 5,
    reviewText: "Rice was fragrant, meat was soft, and the portion honestly felt worth the price.",
    createdAt: "2026-04-03T13:16:00.000Z",
    isVisible: true,
    isReported: false,
  },
];

export const restaurants: Restaurant[] = restaurantSeeds.map(
  ({ forceClosed = false, ratingSummary, ...restaurant }) => {
    const resolvedRatingSummary = summarizeRatings(restaurant.id, ratingSummary);

    return {
      ...restaurant,
      isOpen: getRestaurantOpenState(
        restaurant.openingHours,
        new Date(),
        forceClosed,
      ),
      ratingAverage: resolvedRatingSummary.average,
      ratingCount: resolvedRatingSummary.count,
    };
  },
);

export const demoUser: UserProfile = {
  id: "user-demo",
  firstName: "Anika",
  lastName: "Rahman",
  avatarColor: "#FF8FB1",
  defaultAddressId: "address-home",
  savedAddresses: [
    {
      id: "address-home",
      label: "Home",
      addressLine: "House 18, Road 4, Mirpur DOHS",
      area: "Mirpur DOHS",
      landmark: "Near Gate 2",
      location: {
        latitude: 23.8242,
        longitude: 90.3654,
      },
      deliveryNotes: "Call on arrival",
    },
    {
      id: "address-campus",
      label: "Campus",
      addressLine: "Block B, Bashundhara R/A",
      area: "Bashundhara",
      landmark: "Near main gate",
      location: {
        latitude: 23.8145,
        longitude: 90.4262,
      },
    },
    {
      id: "address-office",
      label: "Office",
      addressLine: "Level 7, Kemal Ataturk Avenue, Banani",
      area: "Banani",
      landmark: "Opposite Banani 11",
      location: {
        latitude: 23.7939,
        longitude: 90.4063,
      },
      deliveryNotes: "Leave at reception if unavailable",
    },
  ],
};

export const restaurantOfferMap = Object.fromEntries(
  offers.map((offer) => [offer.id, offer]),
) as Record<string, RestaurantOffer>;

export const restaurantMap = Object.fromEntries(
  restaurants.map((restaurant) => [restaurant.slug, restaurant]),
) as Record<string, Restaurant>;

export const restaurantByIdMap = Object.fromEntries(
  restaurants.map((restaurant) => [restaurant.id, restaurant]),
) as Record<string, Restaurant>;

export const menuItemMap = Object.fromEntries(
  menuItems.map((item) => [item.id, item]),
) as Record<string, MenuItem>;

export const addOnGroupMap = Object.fromEntries(
  addOnGroups.map((group) => [group.id, group]),
) as Record<string, AddOnGroup>;

export const variantGroupMap = Object.fromEntries(
  variantGroups.map((group) => [group.id, group]),
) as Record<string, VariantGroup>;

export const menuCategoriesByRestaurant = menuCategories.reduce<
  Record<string, MenuCategory[]>
>((accumulator, category) => {
  const existing = accumulator[category.restaurantId] ?? [];

  return {
    ...accumulator,
    [category.restaurantId]: [...existing, category].sort(
      (left, right) => left.sortOrder - right.sortOrder,
    ),
  };
}, {});

export const menuItemsByRestaurant = menuItems.reduce<Record<string, MenuItem[]>>(
  (accumulator, item) => {
    const existing = accumulator[item.restaurantId] ?? [];

    return {
      ...accumulator,
      [item.restaurantId]: [...existing, item],
    };
  },
  {},
);

export const ratingsByRestaurant = ratings.reduce<Record<string, RatingReview[]>>(
  (accumulator, rating) => {
    const existing = accumulator[rating.restaurantId] ?? [];

    return {
      ...accumulator,
      [rating.restaurantId]: [...existing, rating],
    };
  },
  {},
);


