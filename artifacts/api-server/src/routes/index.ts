import { Router, type IRouter } from "express";
import healthRouter from "./health";
import communityRouter from "./community";
import platformRouter from "./platform";

const router: IRouter = Router();

router.use(healthRouter);
router.use(communityRouter);
router.use(platformRouter);

export default router;
