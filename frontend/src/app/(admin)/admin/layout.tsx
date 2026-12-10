'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Package,
  ShoppingBag,
  Users,
  Image as ImageIcon,
  BarChart3,
  Menu,
  X,
  User,
  LogOut,
  ChevronRight,
  FolderOpen,
  Layers,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // ─── Hydration Guard ─────────────────────────────────────────────────────
  // Zustand `persist` reads from localStorage asynchronously.
  // Without waiting for hydration, the first render always sees null tokens
  // and the dashboard's useEffect fires an unauthenticated request → 401.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    // Handle case where hydration already completed before this effect ran
    if (useAuthStore.persist.hasHydrated()) {
      setHydrated(true);
    }
    return () => unsub();
  }, []);

  const { user, logout, isAuthenticated } = useAuthStore();

  // After hydration: redirect non-admin users away
  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || !user?.is_staff) {
      router.replace('/login?redirect=/admin');
    }
  }, [hydrated, isAuthenticated, user, router]);

  const menuItems = [
    { label: 'Dashboard', href: '/admin', icon: LayoutGrid },
    { label: 'Products', href: '/admin/products', icon: Package },
    { label: 'Main Categories', href: '/admin/main-categories', icon: Layers },
    { label: 'Categories', href: '/admin/categories', icon: FolderOpen },
    { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
    { label: 'Customers', href: '/admin/customers', icon: Users },
    { label: 'Banners', href: '/admin/banners', icon: ImageIcon },
    { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
  ];

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  // Show a neutral loader while Zustand is rehydrating or auth is being verified
  if (!hydrated || !isAuthenticated || !user?.is_staff) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F5F0]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-[#BA9A73] border-t-transparent animate-spin" />
          <span className="font-poppins text-xs text-neutral-400 uppercase tracking-widest">
            Verifying access...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#F5F5F0]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 bg-charcoal border-r border-charcoal/10 text-warm-white p-8 sticky top-0 h-screen shrink-0">
        <div className="mb-12">
          <Link href="/">
            <span className="font-poppins text-xl tracking-[0.25em] font-semibold text-warm-white">
              Q Albums<span className="text-gold">.</span>
            </span>
          </Link>
          <div className="text-[9px] uppercase tracking-widest text-gold font-medium mt-1">
            Studio Management
          </div>
        </div>

        <nav className="flex-grow flex flex-col gap-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3.5 text-xs font-semibold tracking-wider uppercase transition-all duration-300 rounded-none group ${
                  isActive
                    ? 'bg-gold text-charcoal'
                    : 'text-neutral-400 hover:text-warm-white hover:bg-neutral-800/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={16} className="stroke-[1.5]" />
                  <span>{item.label}</span>
                </div>
                <ChevronRight
                  size={12}
                  className={`opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 ${
                    isActive ? 'text-charcoal' : 'text-neutral-400'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="pt-8 border-t border-neutral-800 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-gold/15 flex items-center justify-center text-gold border border-gold/10">
              <User size={14} />
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold uppercase tracking-wider text-warm-white truncate">
                {user?.full_name || 'Admin User'}
              </div>
              <div className="text-[10px] text-neutral-400 truncate">
                {user?.email || 'admin@aurumalbums.com'}
              </div>
            </div>
          </div>
          <button
            onClick={() => logout()}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-red-400 transition-colors w-full cursor-pointer"
          >
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile/Tablet Drawer Navigation */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={toggleSidebar}
              className="fixed inset-0 z-40 bg-charcoal/40 lg:hidden"
            />
            {/* Sidebar content */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 top-0 z-50 flex flex-col w-72 bg-charcoal text-warm-white p-8 lg:hidden"
            >
              <div className="flex justify-between items-center mb-12">
                <div>
                  <Link href="/" onClick={toggleSidebar}>
                    <span className="font-poppins text-xl font-semibold text-warm-white">
                      Q Albums<span className="text-gold">.</span>
                    </span>
                  </Link>
                  <div className="text-[9px] uppercase tracking-widest text-gold font-medium mt-1">
                    Photo Album
                  </div>
                </div>
                <button
                  onClick={toggleSidebar}
                  className="p-1 text-neutral-400 hover:text-warm-white cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex-grow flex flex-col gap-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={toggleSidebar}
                      className={`flex items-center justify-between px-4 py-3.5 text-xs font-semibold tracking-wider uppercase transition-all duration-300 rounded-none group ${
                        isActive
                          ? 'bg-gold text-charcoal'
                          : 'text-neutral-400 hover:text-warm-white hover:bg-neutral-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={16} className="stroke-[1.5]" />
                        <span>{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-8 border-t border-neutral-800 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gold/15 flex items-center justify-center text-gold border border-gold/10">
                    <User size={14} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-warm-white truncate">
                      {user?.full_name || 'Admin User'}
                    </div>
                    <div className="text-[10px] text-neutral-400 truncate">
                      {user?.email || 'admin@aurumalbums.com'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    toggleSidebar();
                  }}
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-red-400 transition-colors w-full cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-20 bg-warm-white border-b border-luxury-border/30 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSidebar}
              className="p-1 text-charcoal lg:hidden cursor-pointer"
              aria-label="Toggle sidebar"
            >
              <Menu size={20} className="stroke-[1.5]" />
            </button>
            <h2 className="font-poppins text-lg font-medium text-charcoal">
              {menuItems.find((item) => pathname === item.href)?.label || 'Administration'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/" target="_blank">
              <Button variant="outline" size="sm" className="h-9">
                View Website
              </Button>
            </Link>
          </div>
        </header>

        {/* Dashboard Pages Content */}
        <main className="flex-grow p-6 sm:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
