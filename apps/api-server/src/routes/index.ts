import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import metaRouter from "./meta";
import boardsRouter from "./boards";
import columnsRouter from "./columns";
import tasksRouter from "./tasks";
import archiveRouter from "./archive";
import teamsRouter from "./teams";
import attachmentsRouter from "./attachments";
import commentsRouter from "./comments";
import notificationsRouter from "./notifications";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(metaRouter);

// All routes below require authentication
router.use(requireAuth);
router.use(boardsRouter);
router.use(columnsRouter);
router.use(tasksRouter);
router.use(archiveRouter);
router.use(teamsRouter);
router.use(attachmentsRouter);
router.use(commentsRouter);
router.use(notificationsRouter);

export default router;
