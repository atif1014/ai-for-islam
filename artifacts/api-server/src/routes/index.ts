import { Router, type IRouter } from "express";
import healthRouter from "./health";
import communityRouter from "./community";
import platformRouter from "./platform";
import demoRouter from "./demo";
import resourcesRouter from "./resources";
import collaborationRouter from "./collaboration";
import engagementsRouter from "./engagements";
import rolesRouter from "./roles";

const router: IRouter = Router();

router.use(healthRouter);
router.use(communityRouter);
router.use(platformRouter);
router.use(demoRouter);
router.use(resourcesRouter);
router.use(collaborationRouter);
router.use(engagementsRouter);
router.use(rolesRouter);

export default router;
