# Food Delivery Architecture

## Recommended Start Order
1. Backend data model and API contract
2. Admin web
3. Restaurant-owner web
4. Customer app
5. Delivery app

## Why This Order
- Your hardest problem is not screens first, it is flexible commerce data.
- Restaurants will have different offer types, menu structures, add-ons, and availability rules.
- If customer app is built before the data contract is stable, many screens will need rework later.
- Admin and owner panels should shape the real data that the customer app will consume.

## Product Ownership By App

### Admin Web
- Manage platform categories and cuisines
- Manage service areas and delivery zones
- Manage delivery pricing rules and fee logic
- Manage platform banners and campaigns
- Approve or suspend restaurants
- Control featured restaurants and visibility
- Control featured restaurant priority ordering
- Review reported ratings or abusive reviews
- View offer analytics and campaign performance

### Restaurant-Owner Web
- Manage restaurant profile, hours, and delivery settings
- Manage categories and menu items
- Manage add-on groups and option items
- Set item availability and stock-like visibility
- Create restaurant-specific offers
- View ratings and respond later if needed

### Customer App
- Browse restaurants and menus
- See offers and restaurant-specific campaigns
- Add items with variants and add-ons
- Use cart, checkout, payment, and order tracking
- Give ratings and reviews after completed orders

### Delivery App
- Accept and manage assigned deliveries
- Update delivery status
- Navigate and contact customer or restaurant

## Core Data Entities

### Restaurant
- `id`
- `name`
- `slug`
- `logo`
- `coverImage`
- `description`
- `cuisines`
- `priceRange`
- `priceStartsFrom`
- `ratingAverage`
- `ratingCount`
- `deliveryFee`
- `minimumOrder`
- `estimatedDeliveryTime`
- `isOpen`
- `openingHours`
- `serviceAreas`
- `address`
- `location`
- `tags`
- `isFeatured`
- `featuredPriority`
- `activeOfferIds`

### MenuCategory
- `id`
- `restaurantId`
- `name`
- `description`
- `sortOrder`
- `isActive`

### MenuItem
- `id`
- `restaurantId`
- `categoryId`
- `name`
- `description`
- `image`
- `basePrice`
- `discountedPrice`
- `currency`
- `isVeg`
- `isHalal`
- `isAvailable`
- `preparationTime`
- `tagIds`
- `addOnGroupIds`
- `variantGroupIds`

### AddOnGroup
- `id`
- `restaurantId`
- `name`
- `selectionType`
- `isRequired`
- `minSelect`
- `maxSelect`
- `optionIds`

### AddOnOption
- `id`
- `groupId`
- `name`
- `price`
- `isAvailable`

### VariantGroup
- `id`
- `restaurantId`
- `name`
- `isRequired`
- `minSelect`
- `maxSelect`
- `options`

### Offer
- `id`
- `scope`
- `restaurantId`
- `title`
- `subtitle`
- `discountType`
- `discountValue`
- `minOrderAmount`
- `thresholdAmount`
- `maxDiscount`
- `applicableItemIds`
- `startAt`
- `endAt`
- `isActive`
- `code`
- `stackable`

`scope` can be:
- `platform`
- `restaurant`
- `item`

`discountType` can be:
- `percentage`
- `flat`
- `free_delivery`

### OfferAnalytics
- `id`
- `offerId`
- `restaurantId`
- `usageCount`
- `totalDiscountAmount`
- `totalOrderAmount`
- `lastUsedAt`

### DeliveryPricingRule
- `id`
- `zoneId`
- `baseFee`
- `distanceMultiplier`
- `surgeMultiplier`
- `freeDeliveryThreshold`
- `isActive`

### Cart
- `restaurantId`
- `items`
- `pricing`
- `appliedOfferId`
- `deliveryAddressId`
- `paymentMethod`

### CartItem
- `menuItemId`
- `quantity`
- `unitPrice`
- `selectedAddOns`
- `selectedVariants`
- `specialInstructions`

### Address
- `id`
- `userId`
- `label`
- `addressLine`
- `area`
- `landmark`
- `location`
- `deliveryNotes`

### Order
- `id`
- `userId`
- `restaurantId`
- `items`
- `pricing`
- `deliveryAddress`
- `paymentMethod`
- `paymentStatus`
- `orderStatus`
- `timeline`
- `deliveryPartnerId`
- `canRate`

### RatingReview
- `id`
- `orderId`
- `restaurantId`
- `userId`
- `score`
- `reviewText`
- `photoUrls`
- `createdAt`
- `isVisible`
- `isReported`

## Rules We Should Lock Early
- A customer can rate a restaurant only after a completed order.
- Ratings should be tied to `orderId` to prevent fake reviews.
- Restaurant rating summary should be precomputed as `ratingAverage` and `ratingCount`.
- A cart should contain items from one restaurant at a time.
- Add-on groups should support both optional and required selection.
- Offers should support restaurant-specific and platform-wide cases.
- Offers should support automatic threshold discounts, for example above `৳400` get `৳50` off.
- Offer validation must happen on backend even if UI does optimistic behavior.
- Delivery fee should be computed from admin-managed pricing rules, not entered by restaurant owners.
- `deliveryFee` should still be included in restaurant/customer-facing payloads as computed output.
- Featured restaurants should be sortable by admin with explicit priority values.
- Restaurant cards should expose `priceStartsFrom` for quick customer understanding.
- Opening hours should be configurable separately for each day of the week.
- Restaurant and user coordinates should be stored for map visibility and better ETA calculation.
- A user can apply only one voucher or coupon at a time.
- Offer stacking should be disabled unless a future business rule explicitly changes it.

## Frontend Build Strategy

### Step 1
- Lock data contract and create dummy seed data in backend-friendly shape

### Step 2
- Build minimal admin web for categories, campaigns, and restaurant approval
- Include delivery pricing rules, featured ordering, and campaign analytics

### Step 3
- Build restaurant-owner web for menu, add-ons, and offers
- Include day-wise opening hours and restaurant location controls

### Step 4
- Build customer app using the same contract with local dummy data first
- Show `Starts from` pricing, delivery fee, featured priority, ratings, and threshold offers clearly

## Immediate Next Recommendation
- Start by creating shared dummy data models for:
  - restaurants
  - menu categories
  - menu items
  - add-on groups
  - offers
  - ratings
- Then use that same data shape in customer app until backend APIs are ready.
