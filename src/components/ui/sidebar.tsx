import * as React from 'react';
import * as SidebarPrimitive from '@radix-ui/react-navigation-menu';
import { cn } from '@/lib/utils';

const Sidebar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <aside
    ref={ref}
    className={cn(
      'flex h-full w-80 flex-col border-r bg-background',
      className,
    )}
    {...props}
  />
));
Sidebar.displayName = 'Sidebar';

const SidebarHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex items-center gap-4 p-4',
      className,
    )}
    {...props}
  />
));
SidebarHeader.displayName = 'SidebarHeader';

const SidebarFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'p-4 pt-0',
      className,
    )}
    {...props}
  />
));
SidebarFooter.displayName = 'SidebarFooter';

const SidebarTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn(
      'text-sm font-semibold leading-none tracking-tight',
      className,
    )}
    {...props}
  />
));
SidebarTitle.displayName = 'SidebarTitle';

const SidebarMenu = React.forwardRef<
  React.ElementRef<typeof SidebarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SidebarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SidebarPrimitive.Root
    ref={ref}
    className={cn('flex flex-1 flex-col px-2 py-4', className)}
    {...props}
  />
));
SidebarMenu.displayName = SidebarPrimitive.Root.displayName;

const SidebarGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('space-y-1 px-2', className)}
    {...props}
  />
));
SidebarGroup.displayName = 'SidebarGroup';

const SidebarLabel = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn(
      'px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground',
      className,
    )}
    {...props}
  />
));
SidebarLabel.displayName = 'SidebarLabel';

const SidebarItem = React.forwardRef<
  React.ElementRef<typeof SidebarPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SidebarPrimitive.Item>
>(({ className, ...props }, ref) => (
  <SidebarPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex items-center rounded-md px-3 py-2 text-sm outline-none data-[hover]:bg-accent data-[hover]:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground data-[state=closed]:bg-background data-[state=closed]:text-foreground',
      className,
    )}
    {...props}
  />
));
SidebarItem.displayName = SidebarPrimitive.Item.displayName;

import {
  LayoutDashboard,
  FileText,
  Users,
  School,
  Settings,
  ClipboardCheck,
  ScrollText,
} from 'lucide-react';

const ITEMS = [
  { title: 'Tableau de bord', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Exposés', url: '/assignments', icon: FileText },
  { title: 'Soumissions', url: '/submissions', icon: ClipboardCheck },
  { title: 'Utilisateurs', url: '/users', icon: Users },
  { title: 'Classes', url: '/classes', icon: School },
  { title: 'Audit', url: '/audit', icon: ScrollText },
  { title: 'Paramètres', url: '/settings', icon: Settings },
];

export {
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarTitle,
  SidebarMenu,
  SidebarGroup,
  SidebarLabel,
  SidebarItem,
  ITEMS,
};
