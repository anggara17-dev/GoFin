import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, transactionsTable, categoriesTable, accountsTable } from "@workspace/db";
import {
  ListTransactionsQueryParams,
  CreateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  UpdateTransactionBody,
  DeleteTransactionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/transactions", async (req, res): Promise<void> => {
  const query = ListTransactionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { account_id, category_id, type, month, year } = query.data;

  const conditions = [];
  if (account_id != null) conditions.push(eq(transactionsTable.accountId, account_id));
  if (category_id != null) conditions.push(eq(transactionsTable.categoryId, category_id));
  if (type != null) conditions.push(eq(transactionsTable.type, type));
  if (month != null) conditions.push(sql`EXTRACT(MONTH FROM ${transactionsTable.date}) = ${month}`);
  if (year != null) conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);

  const rows = await db
    .select({
      id: transactionsTable.id,
      date: transactionsTable.date,
      description: transactionsTable.description,
      amount: transactionsTable.amount,
      type: transactionsTable.type,
      category_id: transactionsTable.categoryId,
      category_name: categoriesTable.name,
      account_id: transactionsTable.accountId,
      account_name: accountsTable.name,
      notes: transactionsTable.notes,
      created_at: transactionsTable.createdAt,
    })
    .from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${transactionsTable.date} DESC, ${transactionsTable.createdAt} DESC`);

  res.json(rows.map(r => ({ ...r, amount: Number(r.amount), created_at: r.created_at?.toISOString() ?? "" })));
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { date, description, amount, type, category_id, account_id, notes } = parsed.data;

  const dateStr = date instanceof Date ? date.toISOString().split("T")[0] : String(date);

  const [tx] = await db.insert(transactionsTable).values({
    date: dateStr,
    description,
    amount: amount.toString(),
    type,
    categoryId: category_id,
    accountId: account_id,
    notes: notes ?? null,
  }).returning();

  // Update account balance
  if (type === "pemasukan") {
    await db.execute(sql`UPDATE accounts SET balance = balance + ${amount} WHERE id = ${account_id}`);
  } else {
    await db.execute(sql`UPDATE accounts SET balance = balance - ${amount} WHERE id = ${account_id}`);
  }

  const [row] = await db
    .select({
      id: transactionsTable.id,
      date: transactionsTable.date,
      description: transactionsTable.description,
      amount: transactionsTable.amount,
      type: transactionsTable.type,
      category_id: transactionsTable.categoryId,
      category_name: categoriesTable.name,
      account_id: transactionsTable.accountId,
      account_name: accountsTable.name,
      notes: transactionsTable.notes,
      created_at: transactionsTable.createdAt,
    })
    .from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .where(eq(transactionsTable.id, tx.id));

  res.status(201).json({ ...row, amount: Number(row.amount), created_at: row.created_at?.toISOString() ?? "" });
});

router.get("/transactions/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetTransactionParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: transactionsTable.id,
      date: transactionsTable.date,
      description: transactionsTable.description,
      amount: transactionsTable.amount,
      type: transactionsTable.type,
      category_id: transactionsTable.categoryId,
      category_name: categoriesTable.name,
      account_id: transactionsTable.accountId,
      account_name: accountsTable.name,
      notes: transactionsTable.notes,
      created_at: transactionsTable.createdAt,
    })
    .from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .where(eq(transactionsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({ ...row, amount: Number(row.amount), created_at: row.created_at?.toISOString() ?? "" });
});

router.patch("/transactions/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateTransactionParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Get old transaction to reverse balance effect
  const [old] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, params.data.id));
  if (!old) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  // Reverse old balance effect
  if (old.type === "pemasukan") {
    await db.execute(sql`UPDATE accounts SET balance = balance - ${old.amount} WHERE id = ${old.accountId}`);
  } else {
    await db.execute(sql`UPDATE accounts SET balance = balance + ${old.amount} WHERE id = ${old.accountId}`);
  }

  const { date, description, amount, type, category_id, account_id, notes } = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (date !== undefined) updateData.date = date instanceof Date ? date.toISOString().split("T")[0] : String(date);
  if (description !== undefined) updateData.description = description;
  if (amount !== undefined) updateData.amount = amount.toString();
  if (type !== undefined) updateData.type = type;
  if (category_id !== undefined) updateData.categoryId = category_id;
  if (account_id !== undefined) updateData.accountId = account_id;
  if (notes !== undefined) updateData.notes = notes;

  const [updated] = await db
    .update(transactionsTable)
    .set(updateData)
    .where(eq(transactionsTable.id, params.data.id))
    .returning();

  // Apply new balance effect
  const newAmount = amount ?? Number(old.amount);
  const newType = type ?? old.type;
  const newAccountId = account_id ?? old.accountId;
  if (newType === "pemasukan") {
    await db.execute(sql`UPDATE accounts SET balance = balance + ${newAmount} WHERE id = ${newAccountId}`);
  } else {
    await db.execute(sql`UPDATE accounts SET balance = balance - ${newAmount} WHERE id = ${newAccountId}`);
  }

  const [row] = await db
    .select({
      id: transactionsTable.id,
      date: transactionsTable.date,
      description: transactionsTable.description,
      amount: transactionsTable.amount,
      type: transactionsTable.type,
      category_id: transactionsTable.categoryId,
      category_name: categoriesTable.name,
      account_id: transactionsTable.accountId,
      account_name: accountsTable.name,
      notes: transactionsTable.notes,
      created_at: transactionsTable.createdAt,
    })
    .from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .where(eq(transactionsTable.id, updated.id));

  res.json({ ...row, amount: Number(row.amount), created_at: row.created_at?.toISOString() ?? "" });
});

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteTransactionParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [old] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, params.data.id));
  if (!old) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  // Reverse balance effect
  if (old.type === "pemasukan") {
    await db.execute(sql`UPDATE accounts SET balance = balance - ${old.amount} WHERE id = ${old.accountId}`);
  } else {
    await db.execute(sql`UPDATE accounts SET balance = balance + ${old.amount} WHERE id = ${old.accountId}`);
  }

  await db.delete(transactionsTable).where(eq(transactionsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
