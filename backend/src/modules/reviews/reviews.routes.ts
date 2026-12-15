import { Router } from "express";
import { reviewsController } from "./reviews.controller";

const reviewsRouter = Router();

reviewsRouter.get("/", reviewsController.listLatestPublic);

export { reviewsRouter };
