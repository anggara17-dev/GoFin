import { Router, type IRouter } from "express";
import { db, accountsTable } from "@workspace/db";
import { CreateAccountBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/accounts", async (_req, res): Promise<void> => {
  const rows = await db.select().from(accountsTable).orderBy(accountsTable.name);
  res.json(rows.map(r => ({ ...r, balance: Number(r.balance) })));
});

router.post("/accounts", async (req, res): Promise<void> => {
  const parsed = CreateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, type, initial_balance } = parsed.data;
  const [account] = await db.insert(accountsTable).values({
    name,
    type,
    balance: (initial_balance ?? 0).toString(),
  }).returning();

  res.status(201).json({ ...account, balance: Number(account.balance) });
});

export default router;
