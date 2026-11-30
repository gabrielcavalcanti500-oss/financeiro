import {
  ArrowLeftRight,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Tags,
  Wallet, CalendarClock, Target,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  mobile: boolean; // aparece na barra inferior?
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard, mobile: true },
  { href: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, mobile: true },
  { href: "/cartoes", label: "Cartões", icon: CreditCard, mobile: true },
  { href: "/a-pagar", label: "A pagar", icon: CalendarClock, mobile: false },
  { href: "/contas", label: "Contas", icon: Wallet, mobile: false },
  { href: "/categorias", label: "Categorias", icon: Tags, mobile: false },
  { href: "/orcamentos", label: "Orçamentos", icon: PiggyBank, mobile: false },
  { href: "/metas", label: "Metas", icon: Target, mobile: false },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3, mobile: false },
  { href: "/configuracoes", label: "Ajustes", icon: Settings, mobile: true },
];