import { useState } from "react";
import { useGetLabaRugi, getGetLabaRugiQueryKey } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { format } from "date-fns";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";

export function LabaRugi() {
  const [month, setMonth] = useState<string>(new Date().getMonth() + 1 + "");
  const [year, setYear] = useState<string>(new Date().getFullYear() + "");

  const { data: laporan, isLoading } = useGetLabaRugi(
    { month: parseInt(month), year: parseInt(year) },
    { query: { queryKey: getGetLabaRugiQueryKey({ month: parseInt(month), year: parseInt(year) }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Laba Rugi</h1>
          <p className="text-muted-foreground mt-1">Laporan pendapatan dan beban.</p>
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

      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-muted rounded-xl"></div>
          <div className="h-64 bg-muted rounded-xl"></div>
        </div>
      ) : laporan ? (
        <>
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex flex-col items-center justify-center text-center space-y-2">
                <span className="text-muted-foreground font-medium uppercase tracking-wider text-sm">Laba Bersih</span>
                <span className={`text-4xl font-bold ${laporan.laba_bersih < 0 ? 'text-destructive' : 'text-primary'}`}>
                  {formatRupiah(laporan.laba_bersih)}
                </span>
                <span className="text-sm text-muted-foreground">Periode: {laporan.period}</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="bg-[#0eb177]/5 border-b pb-4">
                <CardTitle className="text-[#0eb177] flex justify-between">
                  <span>Pendapatan</span>
                  <span>{formatRupiah(laporan.total_pendapatan)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {laporan.pendapatan.length === 0 ? (
                      <TableRow>
                        <TableCell className="text-center py-6 text-muted-foreground">Tidak ada pendapatan</TableCell>
                      </TableRow>
                    ) : (
                      laporan.pendapatan.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{item.category_name}</TableCell>
                          <TableCell className="text-right">{formatRupiah(item.total)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="bg-destructive/5 border-b pb-4">
                <CardTitle className="text-destructive flex justify-between">
                  <span>Beban</span>
                  <span>{formatRupiah(laporan.total_beban)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {laporan.beban.length === 0 ? (
                      <TableRow>
                        <TableCell className="text-center py-6 text-muted-foreground">Tidak ada beban</TableCell>
                      </TableRow>
                    ) : (
                      laporan.beban.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{item.category_name}</TableCell>
                          <TableCell className="text-right">{formatRupiah(item.total)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
