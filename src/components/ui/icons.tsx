import type { ComponentType } from "react";
import {
  Archive,
  ArrowCounterClockwise,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowsLeftRight,
  AirplaneTilt,
  Bank,
  Barbell,
  Bell,
  BoxArrowUp,
  Briefcase,
  Buildings,
  CalendarBlank,
  CalendarCheck,
  CalendarDots,
  Car,
  CaretDown,
  CaretLeft,
  CaretRight,
  ChartBar,
  ChartLineUp,
  Check,
  CheckCircle,
  CircleNotch,
  Clipboard,
  Coffee,
  Copy,
  CreditCard,
  Database,
  Desktop,
  DeviceMobile,
  DownloadSimple,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  FileArrowUp,
  FileCode,
  FileText,
  FileXls,
  ForkKnife,
  GameController,
  GasPump,
  Gear,
  Gift,
  GraduationCap,
  Heartbeat,
  House,
  Info,
  Lightning,
  ListChecks,
  MagnifyingGlass,
  Minus,
  Money,
  Moon,
  MoonStars,
  Note,
  Palette,
  PawPrint,
  Pause,
  PencilSimple,
  PiggyBank,
  Play,
  Plus,
  Receipt,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  SignOut,
  SlidersHorizontal,
  Sparkle,
  SquaresFour,
  Storefront,
  Sun,
  SunHorizon,
  Tag,
  Target,
  Trash,
  TrendDown,
  TrendUp,
  Trophy,
  TShirt,
  UploadSimple,
  UserCircle,
  Wallet,
  WarningCircle,
  X,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon, IconProps } from "@phosphor-icons/react";

type AppIconProps = IconProps & { strokeWidth?: number };

/** Mantém a assinatura usada no app, mas renderiza ícones Phosphor (duotone por padrão). */
export type LucideIcon = ComponentType<AppIconProps>;

function createIcon(Base: PhosphorIcon): LucideIcon {
  function AppIcon({ strokeWidth, weight, ...props }: AppIconProps) {
    const resolvedWeight = weight ?? (strokeWidth !== undefined && strokeWidth >= 2.3 ? "bold" : "duotone");
    return <Base weight={resolvedWeight} {...props} />;
  }
  AppIcon.displayName = Base.displayName ?? "AppIcon";
  return AppIcon;
}

export const ArchiveIcon = createIcon(Archive);
export { ArchiveIcon as Archive };
export const ArchiveRestore = createIcon(BoxArrowUp);
export const ArrowDownRightIcon = createIcon(ArrowDownRight);
export { ArrowDownRightIcon as ArrowDownRight };
export const ArrowLeftIcon = createIcon(ArrowLeft);
export { ArrowLeftIcon as ArrowLeft };
export const ArrowLeftRight = createIcon(ArrowsLeftRight);
export const ArrowRightIcon = createIcon(ArrowRight);
export { ArrowRightIcon as ArrowRight };
export const ArrowUpRightIcon = createIcon(ArrowUpRight);
export { ArrowUpRightIcon as ArrowUpRight };
export const Banknote = createIcon(Money);
export const BarChart3 = createIcon(ChartBar);
export const BellIcon = createIcon(Bell);
export { BellIcon as Bell };
export const BriefcaseIcon = createIcon(Briefcase);
export { BriefcaseIcon as Briefcase };
export const Building2 = createIcon(Buildings);
export const CalendarCheckIcon = createIcon(CalendarCheck);
export { CalendarCheckIcon as CalendarCheck };
export const CalendarClock = createIcon(CalendarDots);
export const CalendarDays = createIcon(CalendarBlank);
export const CalendarRange = createIcon(CalendarDots);
export const CarIcon = createIcon(Car);
export { CarIcon as Car };
export const ChartColumnIncreasing = createIcon(ChartBar);
export const ChartNoAxesCombined = createIcon(ChartLineUp);
export const CheckIcon = createIcon(Check);
export { CheckIcon as Check };
export const ChevronDown = createIcon(CaretDown);
export const ChevronLeft = createIcon(CaretLeft);
export const ChevronRight = createIcon(CaretRight);
export const CircleAlert = createIcon(WarningCircle);
export const CircleCheck = createIcon(CheckCircle);
export const ClipboardPaste = createIcon(Clipboard);
export const CoffeeIcon = createIcon(Coffee);
export { CoffeeIcon as Coffee };
export const CopyIcon = createIcon(Copy);
export { CopyIcon as Copy };
export const CreditCardIcon = createIcon(CreditCard);
export { CreditCardIcon as CreditCard };
export const DatabaseBackup = createIcon(Database);
export const DownloadIcon = createIcon(DownloadSimple);
export { DownloadIcon as Download };
export const Dumbbell = createIcon(Barbell);
export const EyeIcon = createIcon(Eye);
export { EyeIcon as Eye };
export const EyeOff = createIcon(EyeSlash);
export const FileJson = createIcon(FileCode);
export const FileSpreadsheet = createIcon(FileXls);
export const FileTextIcon = createIcon(FileText);
export { FileTextIcon as FileText };
export const FileUp = createIcon(FileArrowUp);
export const Fuel = createIcon(GasPump);
export const Gamepad2 = createIcon(GameController);
export const GiftIcon = createIcon(Gift);
export { GiftIcon as Gift };
export const GraduationCapIcon = createIcon(GraduationCap);
export { GraduationCapIcon as GraduationCap };
export const HeartPulse = createIcon(Heartbeat);
export const Home = createIcon(House);
export const InfoIcon = createIcon(Info);
export { InfoIcon as Info };
export const Landmark = createIcon(Bank);
export const LayoutGrid = createIcon(SquaresFour);
export const ListChecksIcon = createIcon(ListChecks);
export { ListChecksIcon as ListChecks };
export const LoaderCircle = createIcon(CircleNotch);
export const LogOut = createIcon(SignOut);
export const Mail = createIcon(EnvelopeSimple);
export const MailCheck = createIcon(EnvelopeSimple);
export const MinusIcon = createIcon(Minus);
export { MinusIcon as Minus };
export const Monitor = createIcon(Desktop);
export const MoonIcon = createIcon(Moon);
export { MoonIcon as Moon };
export const MoonStar = createIcon(MoonStars);
export const PaletteIcon = createIcon(Palette);
export { PaletteIcon as Palette };
export const PauseIcon = createIcon(Pause);
export { PauseIcon as Pause };
export const PawPrintIcon = createIcon(PawPrint);
export { PawPrintIcon as PawPrint };
export const Pencil = createIcon(PencilSimple);
export const PiggyBankIcon = createIcon(PiggyBank);
export { PiggyBankIcon as PiggyBank };
export const Plane = createIcon(AirplaneTilt);
export const PlayIcon = createIcon(Play);
export { PlayIcon as Play };
export const PlusIcon = createIcon(Plus);
export { PlusIcon as Plus };
export const ReceiptIcon = createIcon(Receipt);
export { ReceiptIcon as Receipt };
export const ReceiptText = createIcon(Receipt);
export const RepeatIcon = createIcon(Repeat);
export { RepeatIcon as Repeat };
export const RotateCcw = createIcon(ArrowCounterClockwise);
export const Search = createIcon(MagnifyingGlass);
export const Settings = createIcon(Gear);
export const Settings2 = createIcon(SlidersHorizontal);
export const ShieldCheckIcon = createIcon(ShieldCheck);
export { ShieldCheckIcon as ShieldCheck };
export const Shirt = createIcon(TShirt);
export const ShoppingBagIcon = createIcon(ShoppingBag);
export { ShoppingBagIcon as ShoppingBag };
export const Smartphone = createIcon(DeviceMobile);
export const Sparkles = createIcon(Sparkle);
export const StickyNote = createIcon(Note);
export const Store = createIcon(Storefront);
export const SunIcon = createIcon(Sun);
export { SunIcon as Sun };
export const Sunrise = createIcon(SunHorizon);
export const TagIcon = createIcon(Tag);
export { TagIcon as Tag };
export const Tags = createIcon(Tag);
export const TargetIcon = createIcon(Target);
export { TargetIcon as Target };
export const Trash2 = createIcon(Trash);
export const TrendingDown = createIcon(TrendDown);
export const TrendingUp = createIcon(TrendUp);
export const TrophyIcon = createIcon(Trophy);
export { TrophyIcon as Trophy };
export const Upload = createIcon(UploadSimple);
export const UserRound = createIcon(UserCircle);
export const Utensils = createIcon(ForkKnife);
export const WalletIcon = createIcon(Wallet);
export { WalletIcon as Wallet };
export const XIcon = createIcon(X);
export { XIcon as X };
export const Zap = createIcon(Lightning);
