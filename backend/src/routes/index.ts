import { Router } from "express";
import { adminRouter } from "../modules/admin/admin.routes";
import { adminAttributesRouter } from "../modules/attributes/adminAttributes.routes";
import { adminAuthRouter } from "../modules/auth/adminAuth.routes";
import { authRouter } from "../modules/auth/auth.routes";
import { adminBrandsRouter } from "../modules/brands/adminBrands.routes";
import { brandsRouter } from "../modules/brands/brands.routes";
import { cartRouter } from "../modules/cart/cart.routes";
import { adminCategoriesRouter } from "../modules/categories/adminCategories.routes";
import { categoriesRouter } from "../modules/categories/categories.routes";
import { checkoutRouter } from "../modules/checkout/checkout.routes";
import {
  adminMessagesRouter,
  contactRouter,
} from "../modules/contact/contact.routes";
import { customerRouter } from "../modules/customer/customer.routes";
import { adminInventoryRouter } from "../modules/inventory/adminInventory.routes";
import { adminOrdersRouter } from "../modules/orders/adminOrders.routes";
import { adminPaymentsRouter } from "../modules/payments/adminPayments.routes";
import { paymentsRouter } from "../modules/payments/payments.routes";
import { adminProductsRouter } from "../modules/products/adminProducts.routes";
import { productsRouter } from "../modules/products/products.routes";
import { adminReturnsRouter } from "../modules/returns/adminReturns.routes";
import { adminReviewsRouter } from "../modules/reviews/adminReviews.routes";
import { reviewsRouter } from "../modules/reviews/reviews.routes";
import { adminShipmentsRouter } from "../modules/shiprocket/adminShipments.routes";
import { wishlistRouter } from "../modules/wishlist/wishlist.routes";
import { bannersRouter } from "./banners.routes";
import { cmsRouter } from "./cms.routes";
import { healthRouter } from "./health.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin/auth", adminAuthRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/admin/categories", adminCategoriesRouter);
apiRouter.use("/admin/brands", adminBrandsRouter);
apiRouter.use("/admin/attributes", adminAttributesRouter);
apiRouter.use("/admin/products", adminProductsRouter);
apiRouter.use("/admin/inventory", adminInventoryRouter);
apiRouter.use("/admin/orders", adminOrdersRouter);
apiRouter.use("/admin/shipments", adminShipmentsRouter);
apiRouter.use("/admin/payments", adminPaymentsRouter);
apiRouter.use("/admin/returns", adminReturnsRouter);
apiRouter.use("/admin/reviews", adminReviewsRouter);
apiRouter.use("/admin/messages", adminMessagesRouter);
apiRouter.use("/contact", contactRouter);
apiRouter.use("/categories", categoriesRouter);
apiRouter.use("/brands", brandsRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/banners", bannersRouter);
apiRouter.use("/reviews", reviewsRouter);
apiRouter.use("/cms", cmsRouter);
apiRouter.use("/cart", cartRouter);
apiRouter.use("/checkout", checkoutRouter);
apiRouter.use("/payments", paymentsRouter);
apiRouter.use("/wishlist", wishlistRouter);
apiRouter.use("/customer", customerRouter);

export { apiRouter };
