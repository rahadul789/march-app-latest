# Customer App QA Checklist

Use this as a practical pass before backend integration or release QA.

## 1. App Entry
- App opens to splash screen
- Splash moves to location flow or home correctly
- No blank white screen on cold start
- App restart keeps persisted state correctly

## 2. Location Flow
- Permission allowed -> current location loads correctly
- Permission denied -> proper fallback screen shows
- Open location picker from home header
- Open choose-from-map screen
- Fine-tune pin and save location
- Reopen map and confirm previously tuned location stays selected
- Saved locations show correct details, not generic placeholders
- Big addresses do not overlap or flicker
- Optional address details field stays visible above keyboard
- Saved location sync is correct across:
  - Home
  - Checkout
  - Profile
  - Payment screens

## 3. Home Screen
- Header row layout stays correct: location + cart + profile
- Search opens browse flow correctly
- Featured, deals, and near sections render properly
- Empty states show correctly if data is missing
- Restaurant card press opens correct restaurant

## 4. Browse Screen
- Sticky search works while scrolling
- Filter modal opens and closes cleanly
- Applying filters changes results
- Applied filter pills remove correctly
- Recent searches appear only when intended
- Trending and recently viewed behave correctly
- Empty result state shows helpful actions

## 5. Restaurant Details
- Restaurant top info loads correctly
- Menu search works
- Category chips scroll and select correctly
- Add to cart works for simple items
- Add-ons and variants work for customizable items
- Voucher/progress hint under cart CTA behaves correctly
- Restaurant info sheet opens and closes correctly

## 6. Cart
- Item quantity controls work
- Edit/remove items work
- Voucher field accepts valid code
- Invalid code shows proper message
- Threshold voucher progress updates correctly
- Threshold voucher auto-applies when eligible
- Applied voucher remove button works
- Free delivery voucher deducts delivery charge correctly
- Reorder banner shows correctly when coming from past order

## 7. Auth Flow
- Guest user can browse, add to cart, and apply vouchers
- Checkout redirects unauthenticated user to login
- Orders tab requires login
- Profile tab requires login
- After login, user returns to the exact intended page
- Google sign-in mock flow works
- Phone auth flow works
- OTP resend countdown works
- Change number flow works
- Google user must verify phone before placing order

## 8. Checkout
- Address change flow opens correctly
- Payment method selection works
- Contactless toggle works
- Rider tip selection updates total
- Offline state blocks checkout correctly
- bKash route opens when selected
- COD places order directly
- Order success feedback appears after order placement

## 9. Orders
- Active orders show in active section
- Delivered orders show in past orders section
- Cancelled orders show in cancelled section
- Active order card opens correct order
- Only active orders show `Track live`
- Delivered orders do not show `Track live`

## 10. Order Details
- Just placed banner appears once after order placement
- Back button returns to Orders, not Cart
- `Track live` button opens tracking screen for active orders
- Active order shows mini timeline only
- Delivered order shows full timeline
- User can cancel only while status is `placed`
- Restaurant cancelled order shows clear state and refund/help actions
- `Report issue` opens correct screen
- Receipt screen opens correctly
- Reorder works for delivered/cancelled past orders

## 11. Live Tracking
- Waiting state shows for `placed`
- Confirmed state shows for `confirmed`
- Preparing animation shows for `preparing`
- Live map shows only for `picked_up`
- Delivered state hides live map
- Rider and home markers render correctly
- Map movement feels smooth
- Poor network hint appears when needed

## 12. Report Issue / Support
- Report issue screen saves category + optional note
- Submitted issue appears in order details
- Help center links open correct screens
- Live chat screen opens
- Email support opens mail composer
- Payment & refund help copy matches order states

## 13. Profile
- Profile opens only after login
- Personal info edit works
- Google-linked email stays readonly
- Phone change requires OTP verification
- Location and payment pills show correct values
- Help center stays at bottom
- Logout works and returns user to guest mode

## 14. Saved / Notifications
- Saved restaurants open correctly
- Order again works
- Notifications open correct routes
- Mark all read works
- Muted alerts card behaves correctly

## 15. Offline / Weak Network
- Global network banner shows correctly
- Checkout warns or blocks when offline
- Live tracking warns when network is weak/offline
- Support chat input disables when offline

## 16. Visual QA
- No text overflow on small devices
- No clipped buttons or pills
- No broken icons
- No strange spacing at bottom of screens
- No flickering markers or repeated loaders
- Colors for selected states feel clear and intentional

## 17. Regression Cases
- Order placed with COD
- Order placed with bKash
- Restaurant cancelled order
- User cancelled order before acceptance
- Report issue after delivered order
- Report issue after restaurant cancellation
- Reorder past order with available items
- Reorder past order with unavailable items

## Suggested Real Device Pass
1. Android mid-range device
2. Small-screen Android device
3. Poor network simulation
4. App restart persistence check
5. Long address / long note / long review text check

## Bug Logging Format
- Screen:
- Action:
- Expected:
- Actual:
- Device:
- Network state:
- Screenshot/video:
