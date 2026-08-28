import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  TreePine, LayoutDashboard, Home, GitBranch, Users, Baby,
  Heart, Layers, Network, Image, Star, Calendar, Search,
  Settings, Menu, ChevronRight, LogOut, User, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Home, label: 'My Family', path: '/family' },
  { icon: TreePine, label: 'Family Tree', path: '/tree' },
  { icon: Heart, label: 'Amasano', path: '/amasano' },
  { icon: Users, label: 'Members', path: '/members' },
  { icon: Baby, label: 'Children', path: '/children' },
  { icon: Heart, label: 'Marriages', path: '/marriages' },
  { icon: Layers, label: 'Generations', path: '/generations' },
  { icon: GitBranch, label: 'Family Branches', path: '/branches' },
  { icon: Image, label: 'Gallery', path: '/gallery' },
  { icon: Star, label: 'Memories', path: '/gallery' },
  { icon: Calendar, label: 'Important Dates', path: '/dates' },
  { icon: Search, label: 'Search', path: '/search' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

function NavItem({ icon: Icon, label, path, onClick }: { icon: React.ElementType; label: string; path: string; onClick?: () => void }) {
  const location = useLocation();
  const active = location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(path));
  return (
    <Link to={path} onClick={onClick}
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
      )}>
      <Icon className="w-4 h-4 shrink-0" />
      <span className="truncate">{label}</span>
      {active && <ChevronRight className="w-3 h-3 ml-auto shrink-0" />}
    </Link>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { profile, family, familyRole, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="flex flex-col h-full sidebar-dark" style={{ boxShadow: 'var(--shadow-sidebar)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: 'hsl(var(--sidebar-border))' }}>
        <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center shrink-0">
          <TreePine className="w-4 h-4 text-sidebar-primary-foreground" />
        </div>
        <span className="text-lg font-heading font-bold text-sidebar-foreground">IMIZI</span>
        {onClose && (
          <button onClick={onClose} className="ml-auto text-sidebar-foreground/60 hover:text-sidebar-foreground">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Family info */}
      {family && (
        <div className="px-4 py-3 mx-3 mt-3 rounded-lg" style={{ background: 'hsl(var(--sidebar-accent))' }}>
          <div className="flex items-center gap-3 min-w-0">
            {family.photo_url ? (
              <img src={family.photo_url} alt={family.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-sidebar-primary/50 flex items-center justify-center shrink-0">
                <Home className="w-4 h-4 text-sidebar-primary-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-sidebar-foreground truncate">{family.name}</div>
              <div className="text-xs capitalize" style={{ color: 'hsl(var(--sidebar-primary))' }}>{familyRole}</div>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map(item => (
          <NavItem key={item.path + item.label} {...item} onClick={onClose} />
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t" style={{ borderColor: 'hsl(var(--sidebar-border))' }}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-sidebar-accent transition-colors min-w-0">
              <Avatar className="w-8 h-8 shrink-0">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
                  {profile?.full_name?.charAt(0).toUpperCase() || profile?.email?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-sm font-medium text-sidebar-foreground truncate">{profile?.full_name || 'User'}</div>
                <div className="text-xs text-sidebar-foreground/60 truncate">{profile?.email}</div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => navigate('/settings')}><User className="w-4 h-4 mr-2" />Profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/settings')}><Settings className="w-4 h-4 mr-2" />Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className="text-destructive"><LogOut className="w-4 h-4 mr-2" />Sign Out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile header + sheet */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center gap-3 px-4 h-14 border-b border-border bg-card/90 backdrop-blur-sm sticky top-0 z-40">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 bg-sidebar" style={{ background: 'hsl(var(--sidebar-background))' }}>
              <SidebarContent onClose={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <TreePine className="w-5 h-5 text-primary shrink-0" />
            <span className="font-heading font-bold text-foreground text-lg">IMIZI</span>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
