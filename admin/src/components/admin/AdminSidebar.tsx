'use client'

import Link from 'next/link'
import {
  Compass,
  ExternalLink,
  Globe,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { storefrontUrl } from '@/lib/adminApi'
import type { AdminSectionId } from '@/types/admin'

interface AdminSidebarProps {
  activeSection: AdminSectionId
  packageCount: number
  unreadCount: number
  inboxCount: number
  mediaCount: number
  showSignOut?: boolean
  onSignOut?: () => void
}

const NAV_GROUPS: {
  label: string
  items: { id: AdminSectionId; title: string; icon: React.ComponentType<{ className?: string }> }[]
}[] = [
  {
    label: 'Operations',
    items: [
      { id: 'dashboard', title: 'Overview', icon: LayoutDashboard },
      { id: 'inbox', title: 'Enquiries', icon: Inbox },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { id: 'packages', title: 'Packages', icon: Package },
      { id: 'parks', title: 'Destinations', icon: MapPin },
      { id: 'hubs', title: 'Experiences & Stays', icon: Compass },
    ],
  },
  {
    label: 'Site',
    items: [
      { id: 'media', title: 'Photos', icon: Images },
      { id: 'website', title: 'Site & Content', icon: Globe },
    ],
  },
]

export function AdminSidebar({
  activeSection,
  packageCount,
  unreadCount,
  inboxCount,
  mediaCount,
  showSignOut = false,
  onSignOut,
}: AdminSidebarProps) {
  function badgeFor(id: AdminSectionId) {
    if (id === 'inbox') {
      if (unreadCount > 0) return { label: `${unreadCount} new`, highlight: true }
      if (inboxCount > 0) return { label: String(inboxCount), highlight: false }
      return null
    }
    if (id === 'packages') return { label: String(packageCount), highlight: false }
    if (id === 'media') return { label: String(mediaCount), highlight: false }
    return null
  }

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="border-b border-sidebar-border/70 pb-3 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:pb-2.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              tooltip="Nashivai Studio"
              className="studio-press hover:bg-sidebar-accent group-data-[collapsible=icon]:size-9!"
            >
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background group-data-[collapsible=icon]:size-9">
                  <img
                    src="/assets/lion-favicon.png"
                    alt="Nashivai Safaris"
                    className="size-6 object-contain"
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-bold tracking-tight">Nashivai Studio</span>
                  <span className="truncate text-xs text-muted-foreground">Arusha, Tanzania</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.label}>
            {groupIndex > 0 && (
              <div
                aria-hidden="true"
                className="mx-auto my-1 hidden h-px w-5 bg-sidebar-border/80 group-data-[collapsible=icon]:block"
              />
            )}
            <SidebarGroup>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const badge = badgeFor(item.id)
                    const isActive = activeSection === item.id
                    const showCollapsedDot = item.id === 'inbox' && unreadCount > 0
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.id === 'inbox' && unreadCount > 0 ? `${item.title} (${unreadCount} unread)` : item.title}
                          className="studio-press relative"
                        >
                          <Link href={`/${item.id}`}>
                            <Icon className="size-4" />
                            <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
                            {showCollapsedDot && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 right-1.5 hidden size-2 rounded-full bg-amber-600 ring-2 ring-sidebar group-data-[collapsible=icon]:block"
                              />
                            )}
                          </Link>
                        </SidebarMenuButton>
                        {badge && (
                          <SidebarMenuBadge
                            className={
                              badge.highlight
                                ? 'rounded-full bg-amber-600/15 px-1.5 text-[10px] font-semibold text-amber-800 tabular-nums dark:bg-amber-400/20 dark:text-amber-300'
                                : 'tabular-nums text-[11px]'
                            }
                          >
                            {badge.label}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </div>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 pt-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:pt-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="View Live Website" className="studio-press">
              <a href={storefrontUrl('/')} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                <Globe className="size-4" />
                <span className="group-data-[collapsible=icon]:hidden">View Live Website</span>
                <ExternalLink className="ml-auto size-3.5 opacity-60 group-data-[collapsible=icon]:hidden" />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {showSignOut && onSignOut && (
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip="Sign out"
                onClick={onSignOut}
                className="studio-press text-muted-foreground hover:text-foreground"
              >
                <LogOut className="size-4" />
                <span className="group-data-[collapsible=icon]:hidden">Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
