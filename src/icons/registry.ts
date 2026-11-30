import {
  AirplaneTakeoff,
  ClockCounterClockwise,
  DotsThreeVertical,
  Eye,
  FunnelSimple,
  GearSix,
  Image,
  PencilSimple,
  SignOut,
  Trash,
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUpRight,
  Broom,
  Browsers,
  Buildings,
  CalendarBlank,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  Certificate,
  ChartLineUp,
  Check,
  CheckCircle,
  ClipboardText,
  Clock,
  Copy,
  CurrencyCircleDollar,
  Download,
  Drop,
  EnvelopeSimple,
  Factory,
  FileArrowUp,
  FilePdf,
  FileText,
  FirstAid,
  ForkKnife,
  Gauge,
  GlobeHemisphereEast,
  Graph,
  HardHat,
  Handshake,
  IdentificationCard,
  Info,
  Lightning,
  LinkSimple,
  List,
  MagnifyingGlass,
  MapPin,
  Minus,
  Package,
  PaintRoller,
  Path,
  Phone,
  PlayCircle,
  Plus,
  Printer,
  Question,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Stamp,
  Student,
  Suitcase,
  Target,
  Thermometer,
  Translate,
  Truck,
  UserCircle,
  UsersThree,
  Warning,
  Wrench,
  X,
  // brand marks
  FacebookLogo,
  InstagramLogo,
  LinkedinLogo,
  WhatsappLogo,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";

/**
 * Curated icon registry — docs/09 section 6, as amended by D-024.
 *
 * Only icons listed here are importable, so only these are bundled. The CMS
 * icon picker (Phase 7) is generated from this same map, which means an editor
 * can never select an icon the build does not ship.
 *
 * Phosphor `regular` weight only, one stroke. docs/09 section 6 also proposed
 * duotone for feature icons; unslop requires one set at one size and stroke,
 * and a second tone per icon is how the "icon in a pastel circle on every card"
 * template look starts.
 *
 * Names are domain terms, not Phosphor's names, so the picker reads sensibly to
 * a non-technical editor and we can swap the underlying icon without touching
 * content.
 */
export const iconRegistry = {
  // recruitment & deployment
  deployment: AirplaneTakeoff,
  recruitment: UsersThree,
  candidate: UserCircle,
  partnership: Handshake,
  licence: IdentificationCard,
  certificate: Certificate,
  stamp: Stamp,
  visa: Browsers,
  passport: IdentificationCard,
  demandLetter: FileText,
  jobOrder: ClipboardText,
  training: Student,
  assessment: Target,
  interview: Question,
  route: Path,

  // trades & sectors
  construction: HardHat,
  welding: Lightning,
  mechanical: Wrench,
  electrical: Lightning,
  plumbing: Drop,
  hvac: Thermometer,
  painting: PaintRoller,
  scaffolding: Ruler,
  oilAndGas: Drop,
  logistics: Truck,
  warehouse: Package,
  hospitality: ForkKnife,
  cleaning: Broom,
  healthcare: FirstAid,
  retail: ShoppingBag,
  manufacturing: Factory,
  marine: Anchor,
  it: Browsers,
  engineering: Gauge,
  corporate: Buildings,
  security: ShieldCheck,

  // data & reporting
  growth: ChartLineUp,
  metrics: Graph,
  salary: CurrencyCircleDollar,
  schedule: CalendarBlank,
  duration: Clock,

  // contact
  phone: Phone,
  email: EnvelopeSimple,
  location: MapPin,
  whatsapp: WhatsappLogo,

  // social
  facebook: FacebookLogo,
  instagram: InstagramLogo,
  linkedin: LinkedinLogo,
  x: XLogo,
  youtube: YoutubeLogo,

  // interface
  arrowRight: ArrowRight,
  arrowLeft: ArrowLeft,
  arrowUpRight: ArrowUpRight,
  externalLink: ArrowSquareOut,
  caretDown: CaretDown,
  caretUp: CaretUp,
  caretLeft: CaretLeft,
  caretRight: CaretRight,
  menu: List,
  close: X,
  check: Check,
  checkCircle: CheckCircle,
  plus: Plus,
  minus: Minus,
  search: MagnifyingGlass,
  download: Download,
  upload: FileArrowUp,
  pdf: FilePdf,
  print: Printer,
  copy: Copy,
  link: LinkSimple,
  play: PlayCircle,
  info: Info,
  warning: Warning,
  globe: GlobeHemisphereEast,
  suitcase: Suitcase,
  translate: Translate,

  /**
   * The admin (Phase 6).
   *
   * Kept in the same curated registry rather than imported directly where they
   * are used, because the rule the registry exists for — one icon set, one
   * weight, nothing ad hoc — applies to the dashboard exactly as it does to the
   * public site. These eleven are the ones a dense tool needs and the public
   * pages never did: a row menu, a filter, an edit, a delete.
   */
  media: Image,
  users: UsersThree,
  trash: Trash,
  edit: PencilSimple,
  signOut: SignOut,
  more: DotsThreeVertical,
  filter: FunnelSimple,
  preview: Eye,
  settings: GearSix,
  history: ClockCounterClockwise,
} as const;

export type IconName = keyof typeof iconRegistry;

export const iconNames = Object.keys(iconRegistry) as IconName[];
