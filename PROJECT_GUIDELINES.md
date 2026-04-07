# Project Guidelines

## Product Scope
- Build a food delivery platform inspired by Foodpanda UX quality for a startup.
- Current scale target: around 4,500 users and about 350 daily orders.
- Primary audience: Gen-Z users in Bangladesh.

## Applications
1. Customer app
2. Delivery app
3. Restaurant owner web
4. Admin web
5. Backend with Node.js, Express.js, and MongoDB

## Customer App Stack
- React Native with Expo
- Expo Router with file-based routing
- Zustand for global state

## Web Stack
- React with Vite
- React Router DOM
- shadcn/ui for components and styling

## Payments
- bKash
- Cash on Delivery

## Working Preferences
- Follow explicit user instructions first.
- If a better approach or optimization is found, explain it before applying.
- Use global dummy JSON data first, then replace with backend API later.
- Use optimistic updates where appropriate.
- Use haptics/vibration where appropriate.
- Avoid unnecessary re-renders.
- Prioritize performance and fast interactions.
- Build the customer app step by step first.
- Prefer Bangla for collaboration when helpful.
- Customers can submit restaurant ratings and reviews.
- Always display times in 12-hour `AM/PM` format, never 24-hour format.

## UX Direction
- Colorful, charming, modern, visually understandable interface
- Polished animations that feel delightful without hurting performance
- Strong focus on Gen-Z-friendly visual identity
- Web apps should feel modern, smart, and professional

## Product Rules
- Restaurant cards should show a minimum starting price like `Starts from ৳...`
- Delivery fee should be controlled by admin logic, not by restaurant owners
- Delivery fee should still exist in customer-facing data and checkout
- Opening hours must support separate configuration for all 7 days
- Keep restaurant coordinates for maps, delivery support, and ETA improvements
- Admin can prioritize featured restaurants by position/order
- Offers should support threshold-based rules such as automatic discount above a minimum order amount
- Track offer analytics such as usage count and discount amount consumed
- Users can apply only one voucher at a time
