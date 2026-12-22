import React from 'react';
import {
  LayoutDashboard,
  Activity,
  Calendar,
  CheckSquare,
  UserPlus,
  MessageSquare,
  Kanban,
  Users,
  CalendarClock,
  PhoneCall,
  FileText,
  PlusCircle,
  ClipboardList,
  Camera,
  Package,
  MapPin,
  FileCheck,
  FolderKanban,
  ListChecks,
  UserCheck,
  Images,
  Sliders,
  Sparkles,
  Film,
  LayoutGrid,
  Wand2,
  Eye,
  Heart,
  MessageCircle,
  Download,
  BookOpen,
  PenTool,
  FileImage,
  ShieldCheck,
  Printer,
  Truck,
  Building2,
  Wrench,
  Clock,
  AlertTriangle,
  Store,
  Briefcase,
  Receipt,
  CreditCard,
  Coins,
  Flag,
  Wallet,
  TrendingDown,
  RotateCcw,
  PieChart,
  BadgeDollarSign,
  CalendarDays,
  CalendarOff,
  Star,
  BarChart3,
  Bell,
  History,
  Settings,
  HelpCircle,
  Info,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Studio Operations', path: '/studio-operations', icon: Activity },
      { label: 'Shoot Calendar', path: '/calendar', icon: Calendar },
      { label: 'My Tasks', path: '/tasks', icon: CheckSquare },
    ],
  },
  {
    title: 'SALES & CLIENT CRM',
    items: [
      { label: 'Leads', path: '/leads', icon: UserPlus },
      { label: 'Enquiries', path: '/enquiries', icon: MessageSquare },
      { label: 'Sales Pipeline', path: '/pipeline', icon: Kanban },
      { label: 'Client Directory', path: '/clients', icon: Users },
      { label: 'Consultations', path: '/consultations', icon: CalendarClock },
      { label: 'Follow-ups', path: '/follow-ups', icon: PhoneCall },
      { label: 'Quotations', path: '/quotations', icon: FileText },
    ],
  },
  {
    title: 'BOOKINGS',
    items: [
      { label: 'New Booking', path: '/bookings/new', icon: PlusCircle },
      { label: 'All Bookings', path: '/bookings', icon: ClipboardList },
      { label: 'Upcoming Shoots', path: '/upcoming-shoots', icon: Camera },
      { label: 'Photography Packages', path: '/packages', icon: Package },
      { label: 'Shoot Locations', path: '/locations', icon: MapPin },
      { label: 'Booking Confirmations', path: '/booking-confirmations', icon: FileCheck },
    ],
  },
  {
    title: 'CREATIVE PROJECTS',
    items: [
      { label: 'Photography Projects', path: '/projects', icon: FolderKanban },
      { label: 'Shot Lists', path: '/shot-lists', icon: ListChecks },
      { label: 'Photographer Assignments', path: '/assignments', icon: UserCheck },
      { label: 'Media Library', path: '/media-library', icon: Images },
      { label: 'Editing Workflow', path: '/editing', icon: Sliders },
      { label: 'Retouching Queue', path: '/retouching', icon: Sparkles },
      { label: 'Video Production Tracker', path: '/video-tracker', icon: Film },
    ],
  },
  {
    title: 'CLIENT GALLERIES',
    items: [
      { label: 'Gallery Collections', path: '/galleries', icon: LayoutGrid },
      { label: 'Gallery Builder', path: '/gallery-builder', icon: Wand2 },
      { label: 'Client Preview', path: '/client-preview', icon: Eye },
      { label: 'Photo Selection', path: '/photo-selection', icon: Heart },
      { label: 'Gallery Feedback', path: '/gallery-feedback', icon: MessageCircle },
      { label: 'Gallery Downloads', path: '/gallery-downloads', icon: Download },
    ],
  },
  {
    title: 'ALBUMS & DELIVERABLES',
    items: [
      { label: 'Album Orders', path: '/albums', icon: BookOpen },
      { label: 'Album Designer', path: '/album-designer', icon: PenTool },
      { label: 'Album Proofs', path: '/album-proofs', icon: FileImage },
      { label: 'Approval Records', path: '/approvals', icon: ShieldCheck },
      { label: 'Print Orders', path: '/print-orders', icon: Printer },
      { label: 'Delivery Tracker', path: '/deliverables', icon: Truck },
    ],
  },
  {
    title: 'STUDIO RESOURCES',
    items: [
      { label: 'Photographers', path: '/team', icon: Camera },
      { label: 'Studio Spaces', path: '/studio-spaces', icon: Building2 },
      { label: 'Equipment Inventory', path: '/equipment', icon: Wrench },
      { label: 'Equipment Reservations', path: '/equipment-reservations', icon: Clock },
      { label: 'Equipment Maintenance', path: '/maintenance', icon: AlertTriangle },
    ],
  },
  {
    title: 'VENDORS',
    items: [
      { label: 'Supplier Directory', path: '/vendors', icon: Store },
      { label: 'Vendor Work Orders', path: '/vendor-orders', icon: Briefcase },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { label: 'Invoices', path: '/invoices', icon: Receipt },
      { label: 'Client Payments', path: '/payments', icon: CreditCard },
      { label: 'Booking Advances', path: '/advances', icon: Coins },
      { label: 'Payment Milestones', path: '/milestones', icon: Flag },
      { label: 'Outstanding Balances', path: '/outstanding', icon: Wallet },
      { label: 'Expenses', path: '/expenses', icon: TrendingDown },
      { label: 'Refunds', path: '/refunds', icon: RotateCcw },
      { label: 'Project Profitability', path: '/profitability', icon: PieChart },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Employees', path: '/employees', icon: Users },
      { label: 'Attendance', path: '/attendance', icon: CalendarDays },
      { label: 'Leave Management', path: '/leave', icon: CalendarOff },
      { label: 'Payroll', path: '/payroll', icon: BadgeDollarSign },
      { label: 'Client Feedback', path: '/feedback', icon: Star },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Activity History', path: '/activity', icon: History },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings },
      { label: 'Help & User Guide', path: '/help', icon: HelpCircle },
      { label: 'About Software', path: '/about', icon: Info },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
