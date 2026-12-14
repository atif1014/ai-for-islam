import { Router, type IRouter } from "express";
import healthRouter from "./health";
import communityRouter from "./community";
import platformRouter from "./platform";
import demoRouter from "./demo";
import resourcesRouter from "./resources";
import collaborationRouter from "./collaboration";
import engagementsRouter from "./engagements";
import rolesRouter from "./roles";
import communityPortalRouter from "./community-portal";

const router: IRouter = Router();

router.use(healthRouter);
router.use(communityRouter);
router.use(platformRouter);
router.use(demoRouter);
router.use(resourcesRouter);
router.use(collaborationRouter);
router.use(engagementsRouter);
router.use(rolesRouter);
router.use(communityPortalRouter);

export default router;
