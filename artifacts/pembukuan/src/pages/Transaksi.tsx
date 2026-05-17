import { useState } from "react";
import { 
  useListTransactions, 
  getListTransactionsQueryKey,
  useCreateTransaction,
  useDeleteTransaction,
  useListCategories,
  useListAccounts,
  getListCategoriesQueryKey,
  getListAccountsQueryKey
} from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export function Transaksi() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState<string>(new Date().getMonth() + 1 + "");
  const [year, setYear] = useState<string>(new Date().getFullYear() + "");
  const [type, setType] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: transactions, isLoading } = useListTransactions(
    { 
      month: parseInt(month), 
      year: parseInt(year), 
      type: type !== "all" ? type as "pemasukan" | "pengeluaran" : null 
    },
    { 
      query: { 
        queryKey: getListTransactionsQueryKey({ 
          month: parseInt(month), 
          year: parseInt(year), 
          type: type !== "all" ? type as any : null 
        }) 
      } 
    }
  );

  const { data: categories } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const { data: accounts } = useListAccounts({ query: { queryKey: getListAccountsQueryKey() } });

  const createMutation = useCreateTransaction({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
        queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
        setIsDialogOpen(false);
      }
    }
  });

  const deleteMutation = useDeleteTransaction({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
        queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      }
    }
  });

  const [formData, setFormData] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    description: "",
    amount: "",
    type: "pengeluaran" as "pemasukan" | "pengeluaran",
    category_id: "",
    account_id: "",
    notes: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description || !formData.amount || !formData.category_id || !formData.account_id) return;

    createMutation.mutate({
      data: {
        date: formData.date,
        description: formData.description,
        amount: parseInt(formData.amount),
        type: formData.type,
        category_id: parseInt(formData.category_id),
        account_id: parseInt(formData.account_id),
        notes: formData.notes
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Daftar Transaksi</h1>
          <p className="text-muted-foreground mt-1">Kelola pemasukan dan pengeluaran Anda.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Tambah Transaksi
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Tambah Transaksi Baru</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tanggal</label>
                  <Input 
                    type="date" 
                    value={formData.date} 
                    onChange={e => setFormData({...formData, date: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipe</label>
                  <Select value={formData.type} onValueChange={(v: "pemasukan"|"pengeluaran") => setFormData({...formData, type: v, category_id: ""})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pemasukan">Pemasukan</SelectItem>
                      <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Kategori</label>
                <Select value={formData.category_id} onValueChange={v => setFormData({...formData, category_id: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.filter(c => c.type === formData.type).map(cat => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Akun</label>
                <Select value={formData.account_id} onValueChange={v => setFormData({...formData, account_id: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Akun" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts?.map(acc => (
                      <SelectItem key={acc.id} value={acc.id.toString()}>{acc.name} ({acc.type})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Deskripsi</label>
                <Input 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="Cth: Beli bahan baku"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Nominal (Rp)</label>
                <Input 
                  type="number" 
                  value={formData.amount} 
                  onChange={e => setFormData({...formData, amount: e.target.value})}
                  placeholder="150000"
                  required
                  min="0"
                />
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Menyimpan..." : "Simpan Transaksi"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-4 items-center bg-card p-4 border border-border rounded-lg shadow-sm">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Filter:</span>
        </div>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Bulan" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({length: 12}).map((_, i) => (
              <SelectItem key={i+1} value={(i+1).toString()}>{format(new Date(2000, i, 1), 'MMMM')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-[120px]">
            <SelectValue placeholder="Tahun" />
          </SelectTrigger>
          <SelectContent>
            {[2023, 2024, 2025, 2026].map(y => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Semua Tipe" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="pemasukan">Pemasukan</SelectItem>
            <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Deskripsi</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Akun</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">Memuat data...</TableCell>
              </TableRow>
            ) : transactions?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Tidak ada transaksi ditemukan</TableCell>
              </TableRow>
            ) : (
              transactions?.map((trx) => (
                <TableRow key={trx.id}>
                  <TableCell className="whitespace-nowrap">{format(new Date(trx.date), 'dd MMM yyyy')}</TableCell>
                  <TableCell>
                    <div className="font-medium">{trx.description}</div>
                    {trx.notes && <div className="text-xs text-muted-foreground mt-1">{trx.notes}</div>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={trx.type === 'pemasukan' ? 'border-[#0eb177] text-[#0eb177]' : 'border-destructive text-destructive'}>
                      {trx.category_name}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{trx.account_name}</TableCell>
                  <TableCell className={`text-right font-semibold ${trx.type === 'pemasukan' ? 'text-[#0eb177]' : 'text-destructive'}`}>
                    {trx.type === 'pemasukan' ? '+' : '-'}{formatRupiah(trx.amount)}
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => {
                        if(confirm('Hapus transaksi ini?')) {
                          deleteMutation.mutate({ id: trx.id });
                        }
                      }}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
