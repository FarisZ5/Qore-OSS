import {
  LayoutDashboard,
  Users,
  Sparkles,
  Dumbbell,
  Library,
  UtensilsCrossed,
  Calculator,
  Settings,
  CreditCard,
  type LucideIcon,
} from 'lucide-react';

export type NavigationGroup = 'workspace' | 'create' | 'tools' | 'account';
export type MobilePlacement = 'primary' | 'more';

export interface DashboardNavigationItem {
  id: string;
  label: string;
  shortLabel?: string;
  href: string;
  icon: LucideIcon;
  group: NavigationGroup;
  mobilePlacement: MobilePlacement;
  exact?: boolean;
}

export const DASHBOARD_NAVIGATION: DashboardNavigationItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    group: 'workspace',
    mobilePlacement: 'primary',
    exact: true,
  },
  {
    id: 'clients',
    label: 'Clients',
    href: '/dashboard/clients',
    icon: Users,
    group: 'workspace',
    mobilePlacement: 'primary',
  },
  {
    id: 'ai-generator',
    label: 'AI Generator',
    shortLabel: 'AI',
    href: '/dashboard/ai-generator',
    icon: Sparkles,
    group: 'create',
    mobilePlacement: 'primary',
  },
  {
    id: 'builder',
    label: 'Workout Builder',
    shortLabel: 'Builder',
    href: '/dashboard/builder',
    icon: Dumbbell,
    group: 'create',
    mobilePlacement: 'primary',
  },
  {
    id: 'library',
    label: 'Exercise Library',
    href: '/dashboard/library',
    icon: Library,
    group: 'create',
    mobilePlacement: 'more',
  },
  {
    id: 'nutrition',
    label: 'Nutrition',
    href: '/dashboard/nutrition',
    icon: UtensilsCrossed,
    group: 'create',
    mobilePlacement: 'more',
  },
  {
    id: 'calculators',
    label: 'Calculators',
    href: '/dashboard/calculators',
    icon: Calculator,
    group: 'tools',
    mobilePlacement: 'more',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    group: 'account',
    mobilePlacement: 'more',
  },
  {
    id: 'subscription',
    label: 'Plans & Billing',
    href: '/dashboard/subscription',
    icon: CreditCard,
    group: 'account',
    mobilePlacement: 'more',
  },
];

/** Route matching helper for exact vs nested path matching */
export function isNavItemActive(pathname: string, item: { href: string; exact?: boolean }): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Check if any "more" secondary navigation route is currently active */
export function isMoreRouteActive(pathname: string): boolean {
  const secondaryItems = DASHBOARD_NAVIGATION.filter(item => item.mobilePlacement === 'more');
  return secondaryItems.some(item => isNavItemActive(pathname, item));
}

/** Derive current page title for mobile top header */
export function getPageTitle(pathname: string): string {
  const activeItem = DASHBOARD_NAVIGATION.find(item => isNavItemActive(pathname, item));
  return activeItem ? activeItem.label : 'QORE';
}
