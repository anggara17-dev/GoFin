import { useState } from "react";
import { useGetKas, getGetKasQueryKey } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { format } from "date-fns";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export function KasBank() {
  const [month, setMonth] = useState<string>(new Date().getMonth() + 1 + "");
  const [year, setYear] = useState<string>(new Date().getFullYear() + "");

  const { data: kas, isLoading } = useGetKas(
    { month: parseInt(month), year: parseInt(year) },
    { query: { queryKey: getGetKasQueryKey({ month: parseInt(month), year: parseInt(year) }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kas & Bank</h1>
          <p className="text-muted-foreground mt-1">Laporan mutasi kas per akun.</p>
        </div>
        
        <div className="flex gap-4">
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
        </div>
      </div>

      <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Akun</TableHead>
              <TableHead className="text-right">Saldo Awal</TableHead>
              <TableHead className="text-right">Masuk</TableHead>
              <TableHead className="text-right">Keluar</TableHead>
              <TableHead className="text-right bg-muted/50">Saldo Akhir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">Memuat data...</TableCell>
              </TableRow>
            ) : kas?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Tidak ada data kas</TableCell>
              </TableRow>
            ) : (
              kas?.map((k) => (
                <TableRow key={k.account_id}>
                  <TableCell>
                    <div className="font-medium">{k.account_name}</div>
                    <Badge variant="outline" className="mt-1 uppercase text-[10px]">{k.account_type}</Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatRupiah(k.saldo_awal)}</TableCell>
                  <TableCell className="text-right text-[#0eb177]">{formatRupiah(k.total_masuk)}</TableCell>
                  <TableCell className="text-right text-destructive">{formatRupiah(k.total_keluar)}</TableCell>
                  <TableCell className="text-right font-bold bg-muted/50">{formatRupiah(k.saldo_akhir)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
