'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, ShoppingBag } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { Button } from '@/components/ui/Button';

export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, logout, user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const itemCount = useCartStore((state) => state.getItemCount());

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Albums', href: '/albums' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/#footer' },
  ];

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <header className={`sticky top-0 z-40 w-full border-b border-luxury-border/30 transition-all duration-300 ${
      isOpen ? 'bg-white' : 'bg-white/95 backdrop-blur-md'
    }`}>
      <div className="luxury-container flex h-20 items-center justify-between">
        {/* Mobile Menu Icon */}
        <button
          onClick={toggleMenu}
          className="flex h-10 w-10 items-center justify-center text-charcoal md:hidden cursor-pointer"
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={20} className="stroke-[1.5]" /> : <Menu size={20} className="stroke-[1.5]" />}
        </button>

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <p className='font-poppins text-2xl text-charcoal font-bold'>Q</p>
          <span className="font-poppins text-lg  font-semibold text-charcoal transition-colors duration-300 group-hover:text-neutral-500">
            Albums
          </span>
        </Link>


        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-10">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="relative font-poppins text-[11px] uppercase tracking-[0.15em] font-medium text-charcoal/80 hover:text-charcoal transition-colors duration-300 py-1"
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-underline"
                    className="absolute bottom-0 left-0 h-[1.5px] w-full bg-charcoal"
                    transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Actions (Auth / Dashboard Buttons) */}
        <div className="flex items-center gap-6">
          {/* Cart Icon Link */}
          <Link href="/cart" className="relative text-charcoal/80 hover:text-charcoal transition-colors pr-1 cursor-pointer" aria-label="Open cart">
            <ShoppingBag size={18} className="stroke-[1.5]" />
            {mounted && itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-charcoal text-[8px] font-bold text-white shadow-sm">
                {itemCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              {user?.is_staff && (
                <Link href="/admin">
                  <Button variant="outline" size="sm" className="hidden sm:inline-flex border-charcoal/40 text-charcoal hover:bg-charcoal hover:text-white hover:border-charcoal">
                    Admin Panel
                  </Button>
                </Link>
              )}
              <Link href="/account/orders" className="flex items-center gap-2 text-charcoal/80 hover:text-charcoal transition-colors">
                <User size={18} className="stroke-[1.5]" />
                <span className="hidden sm:inline font-poppins text-[10px] uppercase tracking-wider font-semibold">
                  My Orders
                </span>
              </Link>
              <button
                onClick={() => logout()}
                className="font-poppins text-[10px] uppercase tracking-wider font-semibold text-neutral-400 hover:text-white transition-colors cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link href="/login" className="hidden md:inline-flex">
              <Button variant="primary" size="sm" className='bg-charcoal text-white rounded-lg px-5 hover:bg-neutral-800 border-0'>
                Login
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={toggleMenu}
              className="fixed inset-0 top-20 z-30 bg-charcoal md:hidden"
            />

            {/* Sidebar drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 top-20 z-40 w-72 bg-warm-white border-r border-luxury-border/30 p-8 shadow-xl md:hidden"
            >
              <div className="flex flex-col gap-8">
                <nav className="flex flex-col gap-6">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={toggleMenu}
                      className="font-poppins text-xs uppercase tracking-[0.2em] font-medium text-charcoal/80 hover:text-charcoal transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
                <div className="h-[1px] w-full bg-luxury-border/40" />
                <div className="flex flex-col gap-4">
                  {isAuthenticated ? (
                    <>
                      <Link href="/account/orders" onClick={toggleMenu} className="font-poppins text-xs uppercase tracking-[0.2em] font-medium text-charcoal/80">
                        My Keepsakes
                      </Link>
                      {user?.is_staff && (
                        <Link href="/admin" onClick={toggleMenu} className="font-poppins text-xs uppercase tracking-[0.2em] font-medium text-charcoal">
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          logout();
                          toggleMenu();
                        }}
                        className="text-left font-poppins text-xs uppercase tracking-[0.2em] font-medium text-red-500 cursor-pointer"
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <Link href="/login" onClick={toggleMenu}>
                      <Button variant="primary" className="w-full">
                        Login
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
