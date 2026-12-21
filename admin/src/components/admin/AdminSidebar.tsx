import {
  Compass,
  ExternalLink,
  Globe,
  Images,
  Inbox,
  LayoutDashboard,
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
import type { AdminSectionId } from '@/types/admin'

interface AdminSidebarProps {
  activeSection: AdminSectionId
  onSelectSection: (section: AdminSectionId) => void
  packageCount: number
  unreadCount: number
  inboxCount: number
  mediaCount: number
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
  onSelectSection,
  packageCount,
  unreadCount,
  inboxCount,
  mediaCount,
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
      <SidebarHeader className="border-b border-sidebar-border/70 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={() => onSelectSection('dashboard')}
              tooltip="Nashivai Studio"
              className="studio-press hover:bg-sidebar-accent"
            >
              <div className="flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background">
                <img
                  src="/assets/lion-favicon.png"
                  alt="Nashivai Safaris"
                  className="size-6 object-contain"
                />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-bold tracking-tight">Nashivai Studio</span>
                <span className="truncate text-xs text-muted-foreground">Arusha, Tanzania</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const badge = badgeFor(item.id)
                  const isActive = activeSection === item.id
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        className="studio-press"
                        onClick={() => onSelectSection(item.id)}
                      >
                        <Icon className="size-4" />
                        <span>{item.title}</span>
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
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 pt-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Open live website" className="studio-press">
              <a href="/" className="text-muted-foreground hover:text-foreground">
                <Globe className="size-4" />
                <span>View Live Website</span>
                <ExternalLink className="ml-auto size-3.5 opacity-60" />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
