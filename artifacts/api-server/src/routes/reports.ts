import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, transactionsTable, categoriesTable, accountsTable } from "@workspace/db";
import {
  GetSummaryQueryParams,
  GetLabaRugiQueryParams,
  GetNeracaQueryParams,
  GetKasQueryParams,
  GetMonthlyTrendQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports/summary", async (req, res): Promise<void> => {
  const query = GetSummaryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const now = new Date();
  const month = query.data.month ?? now.getMonth() + 1;
  const year = query.data.year ?? now.getFullYear();

  const totals = await db.execute<{ type: string; total: string }>(sql`
    SELECT type, SUM(amount::numeric) as total
    FROM transactions
    WHERE EXTRACT(MONTH FROM date) = ${month}
      AND EXTRACT(YEAR FROM date) = ${year}
    GROUP BY type
  `);

  let total_pemasukan = 0;
  let total_pengeluaran = 0;
  for (const row of totals.rows) {
    if (row.type === "pemasukan") total_pemasukan = Number(row.total);
    else total_pengeluaran = Number(row.total);
  }

  const kasResult = await db.execute<{ total: string }>(sql`
    SELECT SUM(balance::numeric) as total FROM accounts
  `);
  const total_kas = Number(kasResult.rows[0]?.total ?? 0);

  const countResult = await db.execute<{ count: string }>(sql`
    SELECT COUNT(*) as count FROM transactions
    WHERE EXTRACT(MONTH FROM date) = ${month}
      AND EXTRACT(YEAR FROM date) = ${year}
  `);
  const transaction_count = Number(countResult.rows[0]?.count ?? 0);

  const topCategories = await db.execute<{ category_id: string; category_name: string; total: string; type: string }>(sql`
    SELECT t.category_id, c.name as category_name, SUM(t.amount::numeric) as total, t.type
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE EXTRACT(MONTH FROM t.date) = ${month}
      AND EXTRACT(YEAR FROM t.date) = ${year}
    GROUP BY t.category_id, c.name, t.type
    ORDER BY total DESC
    LIMIT 5
  `);

  res.json({
    total_pemasukan,
    total_pengeluaran,
    laba_bersih: total_pemasukan - total_pengeluaran,
    total_kas,
    transaction_count,
    top_categories: topCategories.rows.map(r => ({
      category_id: Number(r.category_id),
      category_name: r.category_name,
      total: Number(r.total),
      type: r.type,
    })),
  });
});

router.get("/reports/laba-rugi", async (req, res): Promise<void> => {
  const query = GetLabaRugiQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const now = new Date();
  const month = query.data.month ?? now.getMonth() + 1;
  const year = query.data.year ?? now.getFullYear();

  const rows = await db.execute<{ category_id: string; category_name: string; total: string; type: string }>(sql`
    SELECT t.category_id, c.name as category_name, SUM(t.amount::numeric) as total, t.type
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE EXTRACT(MONTH FROM t.date) = ${month}
      AND EXTRACT(YEAR FROM t.date) = ${year}
    GROUP BY t.category_id, c.name, t.type
    ORDER BY t.type, total DESC
  `);

  const pendapatan = rows.rows.filter(r => r.type === "pemasukan").map(r => ({
    category_id: Number(r.category_id),
    category_name: r.category_name,
    total: Number(r.total),
    type: r.type,
  }));

  const beban = rows.rows.filter(r => r.type === "pengeluaran").map(r => ({
    category_id: Number(r.category_id),
    category_name: r.category_name,
    total: Number(r.total),
    type: r.type,
  }));

  const total_pendapatan = pendapatan.reduce((sum, r) => sum + r.total, 0);
  const total_beban = beban.reduce((sum, r) => sum + r.total, 0);

  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const period = `${monthNames[month - 1]} ${year}`;

  res.json({
    period,
    total_pendapatan,
    total_beban,
    laba_bersih: total_pendapatan - total_beban,
    pendapatan,
    beban,
  });
});

router.get("/reports/neraca", async (req, res): Promise<void> => {
  const query = GetNeracaQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const year = query.data.year ?? new Date().getFullYear();

  // Assets = account balances
  const accountRows = await db.execute<{ name: string; type: string; balance: string }>(sql`
    SELECT name, type, balance::numeric FROM accounts ORDER BY type, name
  `);

  const aset = accountRows.rows.map(r => ({
    name: `${r.name} (${r.type})`,
    amount: Number(r.balance),
  }));

  const total_aset = aset.reduce((sum, a) => sum + a.amount, 0);

  // Liabilities = pengeluaran kewajiban (simplifed: use cumulative pengeluaran for year as liabilities)
  // For a simple model: liabilities = 0, ekuitas = aset - liabilities
  // In real accounting this needs more structure, but for MVP:
  const totalExpenses = await db.execute<{ total: string }>(sql`
    SELECT COALESCE(SUM(amount::numeric), 0) as total
    FROM transactions
    WHERE type = 'pengeluaran'
      AND EXTRACT(YEAR FROM date) = ${year}
  `);

  // Simplified: kewajiban = outstanding payables (we'll model as 0 for now)
  const kewajiban: { name: string; amount: number }[] = [];
  const total_kewajiban = 0;
  const ekuitas = total_aset - total_kewajiban;

  res.json({
    period: `${year}`,
    total_aset,
    total_kewajiban,
    ekuitas,
    aset,
    kewajiban,
  });
});

router.get("/reports/kas", async (req, res): Promise<void> => {
  const query = GetKasQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const now = new Date();
  const month = query.data.month ?? now.getMonth() + 1;
  const year = query.data.year ?? now.getFullYear();

  const accounts = await db.execute<{ id: string; name: string; type: string; balance: string }>(sql`
    SELECT id, name, type, balance::numeric FROM accounts ORDER BY name
  `);

  const result = [];
  for (const acc of accounts.rows) {
    const inflow = await db.execute<{ total: string }>(sql`
      SELECT COALESCE(SUM(amount::numeric), 0) as total
      FROM transactions
      WHERE account_id = ${Number(acc.id)}
        AND type = 'pemasukan'
        AND EXTRACT(MONTH FROM date) = ${month}
        AND EXTRACT(YEAR FROM date) = ${year}
    `);

    const outflow = await db.execute<{ total: string }>(sql`
      SELECT COALESCE(SUM(amount::numeric), 0) as total
      FROM transactions
      WHERE account_id = ${Number(acc.id)}
        AND type = 'pengeluaran'
        AND EXTRACT(MONTH FROM date) = ${month}
        AND EXTRACT(YEAR FROM date) = ${year}
    `);

    const total_masuk = Number(inflow.rows[0]?.total ?? 0);
    const total_keluar = Number(outflow.rows[0]?.total ?? 0);
    const current_balance = Number(acc.balance);
    // saldo_awal = saldo_akhir - masuk + keluar (reverse from current)
    const saldo_awal = current_balance - total_masuk + total_keluar;

    result.push({
      account_id: Number(acc.id),
      account_name: acc.name,
      account_type: acc.type,
      saldo_awal,
      total_masuk,
      total_keluar,
      saldo_akhir: current_balance,
    });
  }

  res.json(result);
});

router.get("/reports/monthly-trend", async (req, res): Promise<void> => {
  const query = GetMonthlyTrendQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const year = query.data.year ?? new Date().getFullYear();

  const rows = await db.execute<{ month: string; type: string; total: string }>(sql`
    SELECT EXTRACT(MONTH FROM date) as month, type, SUM(amount::numeric) as total
    FROM transactions
    WHERE EXTRACT(YEAR FROM date) = ${year}
    GROUP BY EXTRACT(MONTH FROM date), type
    ORDER BY month
  `);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const trend = [];

  for (let m = 1; m <= 12; m++) {
    const pemasukanRow = rows.rows.find(r => Number(r.month) === m && r.type === "pemasukan");
    const pengeluaranRow = rows.rows.find(r => Number(r.month) === m && r.type === "pengeluaran");
    const pemasukan = Number(pemasukanRow?.total ?? 0);
    const pengeluaran = Number(pengeluaranRow?.total ?? 0);

    trend.push({
      month: m,
      year,
      label: monthNames[m - 1],
      pemasukan,
      pengeluaran,
      laba: pemasukan - pengeluaran,
    });
  }

  res.json(trend);
});

export default router;
