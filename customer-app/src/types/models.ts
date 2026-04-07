export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type DiscountType = "percentage" | "flat" | "free_delivery";
export type OfferScope = "platform" | "restaurant" | "item";
export type OfferApplicationMode = "auto" | "code";
export type SelectionType = "single" | "multiple";
export type PaymentMethod = "cod" | "bkash";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "picked_up"
  | "delivered"
  | "cancelled_by_user"
  | "cancelled_by_restaurant";

export type DaySchedule = {
  isOpen: boolean;
  open: string;
  close: string;
};

export type OpeningHours = Record<Weekday, DaySchedule>;

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Address = {
  id: string;
  label: string;
  addressLine: string;
  area: string;
  landmark?: string;
  location: Coordinates;
  deliveryNotes?: string;
};

export type PromoBanner = {
  id: string;
  title: string;
  subtitle: string;
  label: string;
  primaryColor: string;
  secondaryColor: string;
};

export type RestaurantOffer = {
  id: string;
  scope: OfferScope;
  applicationMode: OfferApplicationMode;
  restaurantId?: string;
  title: string;
  subtitle: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  thresholdAmount?: number;
  maxDiscount?: number;
  code?: string;
  isActive: boolean;
  stackable: false;
  analytics: {
    usageCount: number;
    totalDiscountAmount: number;
  };
};

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  logo: string;
  coverImage: string;
  description: string;
  cuisines: string[];
  priceStartsFrom: number;
  ratingAverage: number;
  ratingCount: number;
  deliveryFee: number;
  minimumOrder: number;
  estimatedDeliveryTimeMinutes: number;
  isOpen: boolean;
  openingHours: OpeningHours;
  address: string;
  serviceAreas: string[];
  location: Coordinates;
  tags: string[];
  isFeatured: boolean;
  featuredPriority: number;
  activeOfferIds: string[];
};

export type MenuCategory = {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
};

export type AddOnOption = {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
};

export type AddOnGroup = {
  id: string;
  restaurantId: string;
  name: string;
  selectionType: SelectionType;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  options: AddOnOption[];
};

export type VariantOption = {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
};

export type VariantGroup = {
  id: string;
  restaurantId: string;
  name: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  options: VariantOption[];
};

export type MenuItem = {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  image: string;
  basePrice: number;
  discountedPrice?: number;
  isPopular?: boolean;
  isVeg: boolean;
  isHalal: boolean;
  isAvailable: boolean;
  preparationTimeMinutes: number;
  tagIds: string[];
  addOnGroupIds: string[];
  variantGroupIds: string[];
};

export type RatingReview = {
  id: string;
  orderId: string;
  restaurantId: string;
  userId: string;
  score: number;
  reviewText: string;
  createdAt: string;
  isVisible: boolean;
  isReported: boolean;
};

export type CartSelectedOption = {
  groupId: string;
  optionId: string;
};

export type CartItem = {
  id: string;
  menuItemId: string;
  quantity: number;
  selectedAddOns: CartSelectedOption[];
  selectedVariants: CartSelectedOption[];
};

export type CartPricing = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
};

export type OrderItemSnapshot = {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  image: string;
  unitPrice: number;
  selectedAddOns: CartSelectedOption[];
  selectedVariants: CartSelectedOption[];
};

export type OrderReview = {
  score: number;
  reviewText: string;
  createdAt: string;
};

export type OrderIssueCategory =
  | "late_delivery"
  | "wrong_or_missing_item"
  | "delivery_problem"
  | "payment_or_refund"
  | "restaurant_cancellation"
  | "other";

export type OrderIssueReport = {
  category: OrderIssueCategory;
  details?: string;
  createdAt: string;
};

export type Order = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  items: OrderItemSnapshot[];
  pricing: CartPricing;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  address: Address;
  note?: string;
  deliveryPreferences?: {
    contactless: boolean;
    riderTip: number;
  };
  placedAt: string;
  review?: OrderReview;
  cancellationReason?: string;
  reportedIssue?: OrderIssueReport;
};

export type UserProfile = {
  id: string;
  firstName: string;
  lastName: string;
  avatarColor: string;
  savedAddresses: Address[];
  defaultAddressId: string;
};
