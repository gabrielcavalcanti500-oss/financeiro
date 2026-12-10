import {
  ArrowLeftRight,
  BarChart3,
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Tags,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavGroup = "Principal" | "Dinheiro" | "Planejamento" | "Análises" | "Conta";

export const NAV_GROUPS: NavGroup[] = ["Principal", "Dinheiro", "Planejamento", "Análises", "Conta"];

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  mobile: boolean; // aparece na barra inferior?
  group: NavGroup; // seção do menu lateral
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard, mobile: true, group: "Principal" },
  { href: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, mobile: true, group: "Principal" },
  { href: "/a-pagar", label: "A pagar", icon: CalendarClock, mobile: false, group: "Principal" },
  { href: "/cartoes", label: "Cartões", icon: CreditCard, mobile: true, group: "Dinheiro" },
  { href: "/contas", label: "Contas", icon: Wallet, mobile: false, group: "Dinheiro" },
  { href: "/orcamentos", label: "Orçamentos", icon: PiggyBank, mobile: false, group: "Planejamento" },
  { href: "/metas", label: "Metas", icon: Target, mobile: false, group: "Planejamento" },
  { href: "/categorias", label: "Categorias", icon: Tags, mobile: false, group: "Planejamento" },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3, mobile: false, group: "Análises" },
  { href: "/configuracoes", label: "Ajustes", icon: Settings, mobile: true, group: "Conta" },
];