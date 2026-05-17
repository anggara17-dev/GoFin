import { Router, type IRouter } from "express";
import healthRouter from "./health";
import transactionsRouter from "./transactions";
import categoriesRouter from "./categories";
import accountsRouter from "./accounts";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(transactionsRouter);
router.use(categoriesRouter);
router.use(accountsRouter);
router.use(reportsRouter);

export default router;
