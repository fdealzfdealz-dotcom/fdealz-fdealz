# Database Design

PostgreSQL relational schema managed via **Prisma ORM** ([schema.prisma](../backend/prisma/schema.prisma)).

## Architecture Highlights

- **Monetary Precision:** All prices, taxes, discounts, shipping totals, and refunds use `Decimal` (`DECIMAL(12, 2)` / `DECIMAL(5, 2)`).
- **Arbitrary Category Nesting:** `Category` uses a self-referencing `parentId -> id` relation (`CategoryHierarchy`) with no fixed `mainCategory`/`subCategory`/`subSubCategory` columns. Application-level cycle prevention is enforced transactionally in [category.service.ts](../backend/src/services/category.service.ts) via `assertNoCategoryCycle`.
- **Multi-Category Products:** `ProductCategory` models a many-to-many relationship between `Product` and `Category` with `isPrimary` and `sortOrder`.
- **Dynamic Category Attributes:** `CategoryAttribute` and `CategoryAttributeOption` define category-specific attributes (e.g., Cable: *Connector Type*, *Cable Length*, *Material*, *Compatibility*; Speaker: *Output Power*, *Connectivity*, *Frequency Response*, *Impedance*). `ProductAttributeValue` stores typed values (`textValue`, `numberValue`, `booleanValue`, or `optionId`).
- **Historical Order Snapshots:** `Order` snapshots `shippingAddressSnapshot` and `billingAddressSnapshot` as JSON; `OrderItem` snapshots `productName`, `productSlug`, `sku`, `variantName`, `variantAttributesSnapshot`, `imageUrl`, `unitPrice`, `taxAmount`, `discountAmount`, and `totalPrice` at purchase time.
- **Indexing:** Indexes are defined on `parentId`, `slug`, `sku`, `status`, `isActive`, foreign keys, and frequently filtered fields (`basePrice`, `isFeatured`, `placedAt`, `trackingNumber`, `quantityOnHand`).

## Entity Relationships by Domain

### 1. Authentication & RBAC
- `User` 1:N `UserRole` N:1 `Role`
- `Role` 1:N `RolePermission` N:1 `Permission`
- `User` 1:N `RefreshToken` (cascade delete)

### 2. Customers
- `User` 1:1 `CustomerProfile` (cascade delete)
- `User` 1:N `Address` (cascade delete)

### 3. Categories
- `Category` (parent) 1:N `Category` (children) via `parentId` (`onDelete: Restrict`)
- `Category` 1:N `CategoryAttribute` 1:N `CategoryAttributeOption`

### 4. Products
- `Brand` 1:N `Product` (`onDelete: SetNull`)
- `Product` 1:N `ProductCategory` N:1 `Category`
- `Product` 1:N `ProductVariant`
- `Product` 1:N `ProductImage` (optional `variantId` -> `ProductVariant`)
- `Product` / `ProductVariant` 1:N `ProductAttributeValue` N:1 `CategoryAttribute` (optional `optionId` -> `CategoryAttributeOption`)
- `Product` 1:N `ProductSpecification`
- `Product` 1:1 `ProductWarranty`
- `Product` 1:N `ProductDocument`

### 5. Inventory
- `ProductVariant` 1:1 `Inventory`
- `Inventory` 1:N `InventoryMovement` (optional `createdById` -> `User`)

### 6. Shopping
- `User` 1:1 `Cart` 1:N `CartItem` N:1 `ProductVariant` (also supports guest `sessionId`)
- `User` 1:N `Wishlist` 1:N `WishlistItem` N:1 `Product` / `ProductVariant`
- `User` 1:N `ProductComparison` N:1 `Product` (also supports guest `sessionId`)

### 7. Promotions
- `Coupon` 1:N `CouponUsage` N:1 `User` & `Order`

### 8. Orders
- `User` 1:N `Order` (`onDelete: Restrict`)
- `Order` 1:N `OrderItem` (optional references to `Product` & `ProductVariant` with `onDelete: SetNull` to preserve history)
- `Order` 1:N `OrderStatusHistory` (optional `changedById` -> `User`)

### 9. Payments
- `Order` 1:N `Payment`
- `Payment` 1:N `PaymentWebhookEvent` (idempotent `eventId` unique key)
- `Payment` / `Order` / `ReturnRequest` 1:N `Refund`

### 10. Shipping
- `Order` 1:N `Shipment` 1:N `ShipmentTrackingEvent`

### 11. Returns
- `Order` / `User` 1:N `ReturnRequest` 1:N `ReturnItem` N:1 `OrderItem`

### 12. Other
- `Product` / `User` / `Order` 1:N `Review` (unique per `productId` + `userId`)
- `Banner` (standalone promotional placement model)
- `CMSPage` (standalone slug-indexed content model)
- `User` 1:N `Notification`
- `StoreSetting` (key-value JSON config, optional `updatedById` -> `User`)
- `User` 1:N `AdminActivityLog`

## Migrations & Seeding

- **Generate Prisma Client:** `npm run prisma:generate`
- **Create/Apply Dev Migration:** `npm run prisma:migrate`
- **Deploy Migrations (Production):** `npm run prisma:migrate:deploy`
- **Run Idempotent Dev Seed:** `npm run prisma:seed` (uses `upsert` and never deletes or resets existing data)
