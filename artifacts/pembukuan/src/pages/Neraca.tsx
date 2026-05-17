import { useState } from "react";
import { useGetNeraca, getGetNeracaQueryKey } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";

export function Neraca() {
  const [year, setYear] = useState<string>(new Date().getFullYear() + "");

  const { data: neraca, isLoading } = useGetNeraca(
    { year: parseInt(year) },
    { query: { queryKey: getGetNeracaQueryKey({ year: parseInt(year) }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Neraca</h1>
          <p className="text-muted-foreground mt-1">Laporan posisi keuangan perusahaan.</p>
        </div>
        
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

      {isLoading ? (
        <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-muted rounded-xl"></div>
          <div className="h-64 bg-muted rounded-xl"></div>
        </div>
      ) : neraca ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <Card>
            <CardHeader className="bg-primary/5 border-b pb-4">
              <CardTitle className="flex justify-between items-center text-primary">
                <span>Aset</span>
                <span className="text-2xl">{formatRupiah(neraca.total_aset)}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableBody>
                  {neraca.aset.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-right">{formatRupiah(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader className="bg-destructive/5 border-b pb-4">
                <CardTitle className="flex justify-between items-center text-destructive">
                  <span>Kewajiban</span>
                  <span className="text-2xl">{formatRupiah(neraca.total_kewajiban)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {neraca.kewajiban.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{formatRupiah(item.amount)}</TableCell>
                      </TableRow>
                    ))}
                    {neraca.kewajiban.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={2} className="text-center py-4 text-muted-foreground">Tidak ada kewajiban</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="bg-amber-500/5 border-b pb-4">
                <CardTitle className="flex justify-between items-center text-amber-600 dark:text-amber-500">
                  <span>Ekuitas</span>
                  <span className="text-2xl">{formatRupiah(neraca.ekuitas)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Modal & Laba Ditahan</TableCell>
                      <TableCell className="text-right">{formatRupiah(neraca.ekuitas)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            
            <div className="p-4 bg-muted/30 border border-border rounded-lg flex justify-between items-center">
              <span className="font-bold">Total Kewajiban & Ekuitas</span>
              <span className="font-bold text-lg">{formatRupiah(neraca.total_kewajiban + neraca.ekuitas)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
