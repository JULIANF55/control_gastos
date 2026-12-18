import {
  Wallet,
  Target,
  ArrowLeftRight,
  Box,
  Calculator,
  Settings,
  Calendar,
  List,
  PieChart,
  Plus,
  Minus,
  ChevronRight,
  ChevronLeft,
  Check,
  AlertCircle,
  Home,
  Tv,
  Bike,
  Utensils,
  Zap,
  Banknote,
  CreditCard,
  Landmark,
  ShieldAlert,
  Bell,
  Download,
  Upload,
  Trash2,
  Sun,
  Moon,
  Sparkles,
  Wrench,
  X,
  Info,
  TrendingUp,
  Layers,
  Clock,
  StickyNote,
  Folder,
  ChevronDown,
  ChevronUp,
  Pin,
} from 'lucide';

const ICONS = {
  wallet: Wallet,
  target: Target,
  movements: ArrowLeftRight,
  box: Box,
  calculator: Calculator,
  settings: Settings,
  calendar: Calendar,
  list: List,
  pie: PieChart,
  plus: Plus,
  minus: Minus,
  'chevron-right': ChevronRight,
  'chevron-left': ChevronLeft,
  check: Check,
  alert: AlertCircle,
  home: Home,
  tv: Tv,
  bike: Bike,
  utensils: Utensils,
  zap: Zap,
  banknote: Banknote,
  'credit-card': CreditCard,
  landmark: Landmark,
  'shield-alert': ShieldAlert,
  bell: Bell,
  download: Download,
  upload: Upload,
  trash: Trash2,
  sun: Sun,
  moon: Moon,
  sparkles: Sparkles,
  wrench: Wrench,
  x: X,
  info: Info,
  trending: TrendingUp,
  layers: Layers,
  clock: Clock,
  note: StickyNote,
  folder: Folder,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  pin: Pin,
};

/**
 * Renderiza un ícono SVG de Lucide 100% local (sin peticiones de red).
 */
export function icon(name, { size = 20, strokeWidth = 2, className = '' } = {}) {
  const nodes = ICONS[name];
  if (!nodes) return '';

  const inner = nodes
    .map(([tag, attrs]) => {
      const attrStr = Object.entries(attrs)
        .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
        .join(' ');
      return `<${tag} ${attrStr}></${tag}>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon ${className}" aria-hidden="true">${inner}</svg>`;
}
