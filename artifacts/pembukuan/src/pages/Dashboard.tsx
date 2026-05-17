import { useGetSummary, useGetMonthlyTrend, getGetSummaryQueryKey, getGetMonthlyTrendQueryKey } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { ArrowDownRight, ArrowUpRight, Wallet, Activity } from "lucide-react";

export function Dashboard() {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  const { data: summary, isLoading: isLoadingSummary } = useGetSummary(
    { month: currentMonth, year: currentYear },
    { query: { queryKey: getGetSummaryQueryKey({ month: currentMonth, year: currentYear }) } }
  );

  const { data: trend, isLoading: isLoadingTrend } = useGetMonthlyTrend(
    { year: currentYear },
    { query: { queryKey: getGetMonthlyTrendQueryKey({ year: currentYear }) } }
  );

  if (isLoadingSummary || isLoadingTrend) {
    return <div className="animate-pulse space-y-4">
      <div className="h-8 w-64 bg-muted rounded"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted rounded-xl"></div>)}
      </div>
      <div className="h-[400px] bg-muted rounded-xl"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Ringkasan keuangan Anda untuk bulan ini.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Laba Bersih</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${summary?.laba_bersih && summary.laba_bersih < 0 ? 'text-destructive' : 'text-primary'}`}>
              {formatRupiah(summary?.laba_bersih || 0)}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pemasukan</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-[#0eb177]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#0eb177]">
              {formatRupiah(summary?.total_pemasukan || 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pengeluaran</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {formatRupiah(summary?.total_pengeluaran || 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Kas & Bank</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatRupiah(summary?.total_kas || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Trend Bulanan {currentYear}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {trend && trend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `Rp ${value / 1000000}M`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatRupiah(value)}
                      cursor={{ fill: 'hsl(var(--muted))' }}
                    />
                    <Legend />
                    <Bar dataKey="pemasukan" name="Pemasukan" fill="hsl(158, 64%, 45%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pengeluaran" name="Pengeluaran" fill="hsl(0, 72%, 51%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  Belum ada data trend tahun ini
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kategori Teratas</CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.top_categories && summary.top_categories.length > 0 ? (
              <div className="space-y-4">
                {summary.top_categories.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-medium">{cat.category_name}</span>
                      <span className="text-xs text-muted-foreground capitalize">{cat.type}</span>
                    </div>
                    <span className={`font-semibold ${cat.type === 'pemasukan' ? 'text-[#0eb177]' : 'text-destructive'}`}>
                      {formatRupiah(cat.total)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground py-8">
                Belum ada data kategori
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
