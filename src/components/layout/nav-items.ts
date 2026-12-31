import {
  ArrowLeftRight,
  CalendarClock,
  ChartColumnIncreasing,
  ChartNoAxesCombined,
  CreditCard,
  FileUp,
  Home,
  Settings,
  Tags,
  Target,
  Wallet,
  type LucideIcon,
} from "@/components/ui/icons";

export type NavGroup = "Principal" | "Dinheiro" | "Planejamento" | "Análises" | "Conta";

export const NAV_GROUPS: NavGroup[] = ["Principal", "Dinheiro", "Planejamento", "Análises", "Conta"];

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  mobile: boolean; // aparece na barra inferior?
  group: NavGroup; // seção do menu lateral
};

// Ordem segue o menu da referência visual (Início, Lançamentos, Cartões, A pagar...).
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Início", icon: Home, mobile: true, group: "Principal" },
  { href: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, mobile: true, group: "Principal" },
  { href: "/importar", label: "Importar extrato", icon: FileUp, mobile: false, group: "Principal" },
  { href: "/cartoes", label: "Cartões", icon: CreditCard, mobile: true, group: "Dinheiro" },
  { href: "/a-pagar", label: "A pagar", icon: CalendarClock, mobile: false, group: "Principal" },
  { href: "/contas", label: "Contas", icon: Wallet, mobile: false, group: "Dinheiro" },
  { href: "/categorias", label: "Categorias", icon: Tags, mobile: false, group: "Planejamento" },
  { href: "/orcamentos", label: "Orçamentos", icon: Target, mobile: false, group: "Planejamento" },
  { href: "/metas", label: "Metas", icon: ChartColumnIncreasing, mobile: false, group: "Planejamento" },
  { href: "/relatorios", label: "Relatórios", icon: ChartNoAxesCombined, mobile: false, group: "Análises" },
  { href: "/configuracoes", label: "Ajustes", icon: Settings, mobile: true, group: "Conta" },
];
