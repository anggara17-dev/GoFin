import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  TrendingUp, 
  Scale, 
  Wallet, 
  Tags, 
  CreditCard
} from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/transaksi", label: "Transaksi", icon: ArrowRightLeft },
    { href: "/laba-rugi", label: "Laba Rugi", icon: TrendingUp },
    { href: "/neraca", label: "Neraca", icon: Scale },
    { href: "/kas", label: "Kas & Bank", icon: Wallet },
    { href: "/kategori", label: "Kategori", icon: Tags },
    { href: "/akun", label: "Akun", icon: CreditCard },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-background md:flex-row">
      <aside className="w-full md:w-64 border-b md:border-r border-border bg-card p-4 flex flex-col gap-2 shrink-0 h-auto md:h-screen md:sticky md:top-0">
        <div className="flex items-center gap-2 px-2 py-4 mb-4">
          <div className="w-8 h-8 rounded bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg">
            P
          </div>
          <span className="font-bold text-xl tracking-tight">Pembukuan</span>
        </div>
        <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <span 
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    isActive 
                      ? "bg-primary/10 text-primary font-medium" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full">
        <div className="mx-auto max-w-6xl">
          {children}
        </div>
      </main>
    </div>
  );
}
