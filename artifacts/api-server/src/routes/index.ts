import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import vendorsRouter from "./vendors";
import servicesRouter from "./services";
import jobsRouter from "./jobs";
import reviewsRouter from "./reviews";
import paymentsRouter from "./payments";
import marketplaceRouter from "./marketplace";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/vendors", vendorsRouter);
router.use("/services", servicesRouter);
router.use("/jobs", jobsRouter);
router.use("/reviews", reviewsRouter);
router.use("/payments", paymentsRouter);
router.use("/marketplace", marketplaceRouter);
router.use("/dashboard", marketplaceRouter);

export default router;
