/**
 * Wrapper "drop-in" autour de lucide-react.
 *
 * - Pour chaque icône Lucide qui possède un PNG équivalent dans
 *   `public/icone_personaliser/`, on exporte un composant maison qui rend
 *   le PNG (via <CustomIcon />) avec une signature identique à Lucide.
 * - Pour toutes les autres icônes, on les ré-exporte telles quelles depuis
 *   lucide-react.
 *
 * Usage : remplacer simplement
 *     import { Foo, Bar } from 'lucide-react';
 *   par
 *     import { Foo, Bar } from '@/lib/lucide-custom';
 *
 * Avantages :
 *  - Aucune ligne à toucher dans les composants existants.
 *  - Les icônes PNG héritent de `currentColor` (mode mask) → text-verde,
 *    text-rosso, dark mode… continuent de fonctionner.
 *  - Les classes Tailwind h-X / w-X dictent la taille (sinon `size` prop).
 */
import type { CSSProperties, MouseEventHandler } from 'react';
import type { LucideIcon } from 'lucide-react';
import { CustomIcon } from '@/components/icons/CustomIcon';

// ---------- Type compatible Lucide ----------
export interface IconProps {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  onClick?: MouseEventHandler<HTMLElement>;
}

// Petite fabrique : crée un composant React qui rend le PNG donné.
//
// On le type comme `LucideIcon` (cast) pour rester drop-in dans tous les
// composants existants qui utilisent `Record<X, LucideIcon>` ou
// `as LucideIcon`. Lucide est en réalité un ForwardRefExoticComponent, mais
// nos icônes ne forwardent pas de ref (on rend un <span>/<img>) → ça reste
// 100% compatible côté JSX.
function makePngIcon(pngName: string): LucideIcon {
  function PngIcon({
    size,
    className,
    style,
    title,
    onClick,
    ...aria
  }: IconProps) {
    return (
      <CustomIcon
        name={pngName}
        size={size}
        className={className}
        style={style}
        title={title}
        onClick={onClick}
        aria-label={aria['aria-label']}
        aria-hidden={aria['aria-hidden']}
      />
    );
  }
  PngIcon.displayName = `PngIcon(${pngName})`;
  return PngIcon as unknown as LucideIcon;
}

// ===========================================================
// 1) Icônes PNG personnalisées (override de Lucide)
// ===========================================================
//
// /!\ Certains fichiers PNG ont un nom légèrement différent du Lucide :
//     - ChevronRigh.png        → ChevronRight
//     - Historique.png         → History
//     - ShoppingBag_emporter   → ShoppingBag
//     - Userplus.png           → UserPlus
//     - creditcard.png         → CreditCard
//     - flags.png              → Flag
//     - x.png                  → X (minuscule)

export const AlertCircle      = makePngIcon('AlertCircle');
export const Apple            = makePngIcon('Apple');
export const ArrowDownToLine  = makePngIcon('ArrowDownToLine');
export const ArrowRight       = makePngIcon('ArrowRight');
export const ArrowUpFromLine  = makePngIcon('ArrowUpFromLine');
export const Award            = makePngIcon('Award');
export const BarChart3        = makePngIcon('BarChart3');
export const Bell             = makePngIcon('Bell');
export const Scooter          = makePngIcon('Scooter'); // 👈 AJOUT : Alias pour le composant KitchenView
export const Building2        = makePngIcon('Building2');
export const CheckCircle2     = makePngIcon('CheckCircle2');
export const ChevronLeft      = makePngIcon('ChevronLeft');
export const ChevronRight     = makePngIcon('ChevronRigh'); // typo nom de fichier
export const ClipboardEdit    = makePngIcon('ClipboardEdit');
export const Clock            = makePngIcon('Clock');
export const Coins            = makePngIcon('Coins');
export const Construction     = makePngIcon('Construction');
export const CreditCard       = makePngIcon('creditcard');
export const Download         = makePngIcon('Download');
export const Eye              = makePngIcon('Eye');
export const EyeOff           = makePngIcon('EyeOff');
export const Filter           = makePngIcon('Filter');
export const Flag             = makePngIcon('flags');
export const Flame            = makePngIcon('Flame');
export const Hash             = makePngIcon('Hash');
export const History          = makePngIcon('Historique');
export const ImageMinus       = makePngIcon('ImageMinus');
export const ImageOff         = makePngIcon('ImageOff');
export const Inbox            = makePngIcon('Inbox');
export const Key              = makePngIcon('Key');
export const Landmark         = makePngIcon('Landmark');
export const Languages        = makePngIcon('Languages');
export const Laptop           = makePngIcon('Laptop');
export const LayoutDashboard  = makePngIcon('LayoutDashboard');
export const LineChart        = makePngIcon('LineChart');
export const Lock             = makePngIcon('Lock');
export const Mail             = makePngIcon('Mail');
export const Map              = makePngIcon('Map');
export const Medal            = makePngIcon('Medal');
export const Megaphone        = makePngIcon('Megaphone');
export const Moon             = makePngIcon('Moon');
export const Package          = makePngIcon('Package');
export const PackagePlus      = makePngIcon('PackagePlus');
export const PanelLeftClose   = makePngIcon('PanelLeftClose');
export const PanelLeftOpen    = makePngIcon('PanelLeftOpen');
export const Percent          = makePngIcon('Percent');
export const PieChart         = makePngIcon('PieChart');
export const Play             = makePngIcon('Play');
export const ReceiptText      = makePngIcon('ReceiptText');
export const RefreshCw        = makePngIcon('RefreshCw');
export const RotateCcw        = makePngIcon('RotateCcw');
export const ScrollText       = makePngIcon('ScrollText');
export const Search           = makePngIcon('Search');
export const Send             = makePngIcon('Send');
export const Settings2        = makePngIcon('Settings2');
export const Shield           = makePngIcon('Shield');
export const ShieldAlert      = makePngIcon('ShieldAlert');
export const ShieldCheck      = makePngIcon('ShieldCheck');
export const ShoppingBag      = makePngIcon('ShoppingBag_emporter');
export const Smartphone       = makePngIcon('Smartphone');
export const Store            = makePngIcon('Store');
export const Sun              = makePngIcon('Sun');
export const Tag              = makePngIcon('Tag');
export const Trash2           = makePngIcon('Trash2');
export const TrendingDown     = makePngIcon('TrendingDown');
export const Trophy           = makePngIcon('Trophy');
export const Upload           = makePngIcon('Upload');
export const User             = makePngIcon('user');
export const UserCog          = makePngIcon('UserCog');
export const UserMinus        = makePngIcon('UserMinus');
export const UserPlus         = makePngIcon('Userplus');
export const UserX            = makePngIcon('UserX');
export const UsersRound       = makePngIcon('UsersRound');
export const UtensilsCrossed  = makePngIcon('UtensilsCrossed');
export const Wallet           = makePngIcon('Wallet');
export const Wifi             = makePngIcon('Wifi');
export const Wrench           = makePngIcon('Wrench');
export const XCircle          = makePngIcon('XCircle');
export const X                = makePngIcon('x');

// ---- Icônes "métier" custom (pas d'équivalent Lucide direct) ----
// Note : si le PNG correspondant n'existe pas dans /icone_personaliser/,
// l'image sera 404. Ajoute simplement le fichier au bon nom.
export const Categorie        = makePngIcon('categorie');
export const Commande         = makePngIcon('categorie'); // alias
export const Delivry          = makePngIcon('delivry');
export const Depenses         = makePngIcon('depenses'); // pièces + flèche rouge ↓ (à déposer)
export const Homme            = makePngIcon('homme');
export const More             = makePngIcon('more');
export const Panier           = makePngIcon('panier');   // à déposer dans /icone_personaliser/
export const Prete            = makePngIcon('prete');
export const Courier            = makePngIcon('scooter');


// ===========================================================
// 2) Toutes les autres icônes : ré-export depuis lucide-react
// ===========================================================
//
// On liste explicitement plutôt que `export *` afin d'éviter les conflits
// avec les overrides ci-dessus.

export {
  // Type Lucide (utilisé en TS)
  type LucideIcon,
  type LucideProps,

  // Logos / commerce
  Banknote,
  Barcode,
  Receipt,
  ShoppingCart,
  Truck,
  Bike,
  CheckCircle,   // 👈 AJOUT : Pour l'icône de validation READY
  // Actions / statuts
  Radar,         // 👈 AJOUT : Pour l'icône PREPARING

  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRightLeft,
  Ban,
  Check,
  CheckCheck,
  CircleCheck,
  CircleDashed,
  MinusCircle,
  Plus,
  Pencil,
  RefreshCcw,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,

  // Navigation / layout
  ChevronDown,
  ChevronUp,
  GripVertical,
  Layers,
  LayoutGrid,
  LayoutList,
  Loader2,
  LogOut,
  Menu,
  MoreHorizontal,
  MoreVertical,
  Settings,

  // Cuisine / restaurant
  ChefHat,
  Utensils,

  // Calendriers / dates
  Calendar,
  CalendarDays,

  // Comms
  BellRing,
  Phone,

  // Mesure / cuisine
  Scale,

  // Sécurité
  ShieldOff,

  // Users
  UserCheck,
  Users,

  // Hardware
  Monitor,

  // Géo
  MapPin,
  Navigation,

  // Radio / broadcast
  Radio,
  RadioReceiver,

  // Misc
  Info,

  // Son
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
