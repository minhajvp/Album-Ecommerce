'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, ShoppingBag, ChevronDown, Search } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { Button } from '@/components/ui/Button';
import { productService } from '@/services/productService';
import { MainCategory, Product } from '@/types/product';

// ─── Individual Category Dropdown ────────────────────────────────────────────
interface CategoryDropdownProps {
  mainCategory: MainCategory;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

const CategoryDropdown: React.FC<CategoryDropdownProps> = ({
  mainCategory,
  isOpen,
  onOpen,
  onClose,
}) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const isActive = pathname.includes(mainCategory.slug);

  return (
    <div
      ref={triggerRef}
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      {/* Trigger */}
      <Link
        href={`/albums?main_category=${mainCategory.slug}`}
        className="flex items-center gap-1.5 relative font-lufga text-[12px] font-normal text-[#000000cc] hover:text-black transition-colors duration-300 py-2 group select-none cursor-pointer"
      >
        <span>{mainCategory.name}</span>
        {mainCategory.subcategories && mainCategory.subcategories.length > 0 && (
          <ChevronDown
            size={10}
            className={`transition-transform duration-300 text-neutral-400 group-hover:text-black ${isOpen ? 'rotate-180' : ''}`}
          />
        )}
        
        {isActive && (
          <motion.span
            layoutId="navbar-underline"
            className="absolute bottom-[-1px] left-0 h-[1px] w-full bg-[#323232]"
            transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
          />
        )}
      </Link>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && mainCategory.subcategories && mainCategory.subcategories.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 z-50 min-w-[200px]"
          >
            {/* Triangle pointer */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-l border-t border-neutral-100 rotate-45" />

            <div className="bg-white border border-neutral-100 shadow-[0_12px_40px_rgba(0,0,0,0.05)] py-2.5 overflow-hidden rounded-2xl">
              {mainCategory.subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/albums?category=${sub.slug}`}
                  onClick={onClose}
                  className="block px-6 py-2.5 font-lufga text-[11px] uppercase tracking-[0.12em] font-medium text-neutral-600 hover:text-black hover:bg-neutral-50 transition-colors duration-200 whitespace-nowrap"
                >
                  {sub.name}
                </Link>
              ))}
              {/* View all link */}
              <div className="border-t border-neutral-100 mt-1.5 pt-1.5">
                <Link
                  href={`/albums?main_category=${mainCategory.slug}`}
                  onClick={onClose}
                  className="block px-6 py-2 font-lufga text-[10px] uppercase tracking-[0.15em] font-semibold text-black hover:text-[#D4AF37] transition-colors duration-200 whitespace-nowrap"
                >
                  View All {mainCategory.name}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Main Navbar ──────────────────────────────────────────────────────────────
export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
  const pathname = usePathname();
  const { isAuthenticated, logout, user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const itemCount = useCartStore((state) => state.getItemCount());

  // Interactive Search States
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load main categories once on mount
  useEffect(() => {
    productService
      .getMainCategories()
      .then((data) => setMainCategories(Array.isArray(data) ? data : []))
      .catch(() => setMainCategories([]));
  }, []);

  // Focus search input when search overlay is revealed
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  // Debounced search logic (300ms delay)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const response = await productService.getProducts({ search: searchQuery });
        setSearchResults(response.results || []);
      } catch (err) {
        console.error('Error searching products:', err);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const toggleMenu = () => setIsOpen(!isOpen);

  // Mobile: expanded subcategory sections
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b border-[#e5e5e7] transition-all duration-300 ${
        isOpen ? 'bg-[#fafafa]' : 'bg-[#fafafa]/90 backdrop-blur-md'
      }`}
    >
      {/* Backdrop layer under dropdown results to close search on clicking outside */}
      {searchOpen && (
        <div 
          className="fixed inset-0 z-30" 
          onClick={() => {
            setSearchOpen(false);
            setSearchQuery('');
            setSearchResults([]);
          }} 
        />
      )}

      <div className="luxury-container flex h-11 items-center justify-between relative">
        {/* Sleek Search Overlay */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="absolute inset-x-0 inset-y-0 bg-[#fafafa] flex items-center justify-between z-50 px-2 md:px-0"
            >
              <div className="flex items-center gap-3 flex-grow max-w-2xl mx-auto w-full relative">
                <Search size={14} className="text-black/50" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search physical premium albums..."
                  className="w-full bg-transparent border-none outline-none font-lufga text-[13px] text-black placeholder-neutral-400 py-1"
                />
                
                {/* Search Results Dropdown Window */}
                <AnimatePresence>
                  {searchQuery.trim() && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-[32px] left-0 right-0 bg-white border border-[#e5e5e7] rounded-b-2xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden z-[100] max-h-[380px] overflow-y-auto w-full"
                    >
                      {searchLoading ? (
                        <div className="py-8 text-center text-xs text-neutral-400 font-lufga flex items-center justify-center gap-2">
                          <span className="animate-spin h-3.5 w-3.5 border-2 border-[#D4AF37] border-t-transparent rounded-full" />
                          Searching our archives...
                        </div>
                      ) : searchResults.length > 0 ? (
                        <div className="py-1 divide-y divide-neutral-50">
                          {searchResults.map((product) => (
                            <Link
                              key={product.id}
                              href={`/albums/${product.slug}/`}
                              onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery('');
                                setSearchResults([]);
                              }}
                              className="flex items-center gap-3.5 px-5 py-3 hover:bg-neutral-50 transition-colors duration-200"
                            >
                              {/* Small micro card image frame */}
                              <div className="relative w-9 h-9 rounded-md overflow-hidden bg-neutral-100 border border-neutral-100 shrink-0">
                                <img
                                  src={product.cover_image}
                                  alt={product.title}
                                  className="object-cover w-full h-full"
                                />
                              </div>
                              
                              <div className="flex-grow text-left space-y-0.5">
                                <h4 className="font-lufga text-[13px] font-semibold text-black tracking-tight leading-none">
                                  {product.title}
                                </h4>
                                <p className="font-lufga text-[10px] text-neutral-400 leading-none">
                                  {(product.specification?.material_type || '').split(' (')[0]} · {product.specification?.album_size}
                                </p>
                              </div>
                              
                              <div className="shrink-0 text-right">
                                <span className="font-lufga text-[12px] font-semibold text-[#D4AF37]">
                                  KD {parseFloat(product.base_price).toFixed(3)}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center text-xs text-neutral-400 font-lufga">
                          No matching luxury albums found.
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-2 text-black/60 hover:text-black transition-colors cursor-pointer shrink-0"
                aria-label="Close search"
              >
                <X size={14} className="stroke-[1.8]" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Menu Icon */}
        <button
          onClick={toggleMenu}
          className="flex h-8 w-8 items-center justify-center text-black md:hidden cursor-pointer"
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={16} className="stroke-[1.8]" /> : <Menu size={16} className="stroke-[1.8]" />}
        </button>

        {/* Logo (Refined, fits the 44px bar) */}
        <Link href="/" className="flex items-center gap-2 group cursor-pointer select-none">
          <span className="font-lufga text-[16px] font-bold text-black tracking-tight group-hover:text-[#D4AF37] transition-colors duration-300">
            Q
          </span>
          <span className="font-lufga text-[11px] uppercase tracking-[0.25em] font-light text-black/70 group-hover:text-black transition-colors duration-300">
            Albums
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-7">
          {/* Home Link */}
          <Link
            href="/"
            className="relative font-lufga text-[12px] font-normal text-[#000000cc] hover:text-black transition-colors duration-300 py-2 select-none"
          >
            Home
            {pathname === '/' && (
              <motion.span
                layoutId="navbar-underline"
                className="absolute bottom-[-1px] left-0 h-[1px] w-full bg-[#323232]"
                transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
              />
            )}
          </Link>

          {/* Dynamic Category Dropdowns with Chevron Down Arrows */}
          {mainCategories.map((mc) => (
            <CategoryDropdown
              key={mc.id}
              mainCategory={mc}
              isOpen={openDropdown === mc.id}
              onOpen={() => setOpenDropdown(mc.id)}
              onClose={() => setOpenDropdown(null)}
            />
          ))}
        </nav>

        {/* Actions (Search / Cart / User Auth Menu) */}
        <div className="flex items-center gap-5">
          {/* Search Icon */}
          <button
            onClick={() => setSearchOpen(true)}
            className="text-black/80 hover:text-black transition-colors cursor-pointer"
            aria-label="Search"
          >
            <Search size={15} className="stroke-[1.8]" />
          </button>

          {/* Cart Icon */}
          <Link
            href="/cart"
            className="relative text-black/80 hover:text-black transition-colors pr-1 cursor-pointer flex items-center justify-center h-8"
            aria-label="Open cart"
          >
            <ShoppingBag size={15} className="stroke-[1.8]" />
            {mounted && itemCount > 0 && (
              <span className="absolute -top-0.5 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black text-[8px] font-bold text-white shadow-sm">
                {itemCount}
              </span>
            )}
          </Link>

          {/* User Account / Login Dropdown (Replaces Login Text) */}
          <div
            className="relative"
            onMouseEnter={() => setUserDropdownOpen(true)}
            onMouseLeave={() => setUserDropdownOpen(false)}
          >
            {isAuthenticated ? (
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center justify-center text-black/80 hover:text-black transition-colors py-2 cursor-pointer"
                aria-label="User account menu"
              >
                <User size={15} className="stroke-[1.8]" />
              </button>
            ) : (
              <Link
                href="/login"
                className="flex items-center justify-center text-black/80 hover:text-black transition-colors py-2 cursor-pointer"
                aria-label="Login"
              >
                <User size={15} className="stroke-[1.8]" />
              </Link>
            )}

            {/* Dropdown Menu */}
            <AnimatePresence>
              {userDropdownOpen && isAuthenticated && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute right-0 mt-2 z-50 min-w-[200px]"
                >
                  {/* Triangle pointer */}
                  <div className="absolute -top-1.5 right-1.5 w-3 h-3 bg-white border-l border-t border-neutral-100 rotate-45" />

                  <div className="bg-white border border-neutral-100 shadow-[0_12px_40px_rgba(0,0,0,0.06)] py-3 overflow-hidden rounded-2xl">
                    {/* User email header */}
                    <div className="px-5 py-2 border-b border-neutral-100 mb-2">
                      <p className="text-[9px] text-neutral-400 uppercase tracking-widest font-bold">Account</p>
                      <p className="text-[12px] font-semibold text-black truncate mt-0.5">{user?.full_name || user?.email}</p>
                    </div>

                    {user?.is_staff && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="block px-5 py-2.5 font-lufga text-[11px] uppercase tracking-[0.12em] font-medium text-[#D4AF37] hover:text-[#b8942b] hover:bg-neutral-50 transition-colors duration-200"
                      >
                        Admin Panel
                      </Link>
                    )}

                    <Link
                      href="/account/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-5 py-2.5 font-lufga text-[11px] uppercase tracking-[0.12em] font-medium text-black/85 hover:text-black hover:bg-neutral-50 transition-colors duration-200"
                    >
                      My Orders
                    </Link>

                    <div className="border-t border-neutral-100 mt-2 pt-2">
                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-5 py-2.5 font-lufga text-[11px] uppercase tracking-[0.12em] font-medium text-red-500 hover:bg-red-50 transition-colors duration-200 cursor-pointer"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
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
              className="fixed inset-0 top-11 z-30 bg-black/30 md:hidden"
            />

            {/* Sidebar drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 top-11 z-40 w-72 bg-[#fafafa] border-r border-[#e5e5e7] p-8 shadow-xl md:hidden overflow-y-auto"
            >
              <div className="flex flex-col gap-6">
                {/* Home */}
                <Link
                  href="/"
                  onClick={toggleMenu}
                  className="font-lufga text-xs uppercase tracking-[0.2em] font-medium text-black hover:text-[#D4AF37] transition-colors"
                >
                  Home
                </Link>

                {/* Dynamic main categories in mobile */}
                {mainCategories.map((mc) => (
                  <div key={mc.id} className="space-y-2">
                    <button
                      onClick={() =>
                        setMobileExpanded((prev) => (prev === mc.id ? null : mc.id))
                      }
                      className="w-full flex items-center justify-between font-lufga text-xs uppercase tracking-[0.2em] font-medium text-black hover:text-[#D4AF37] transition-colors cursor-pointer"
                    >
                      <span>{mc.name}</span>
                      {mc.subcategories && mc.subcategories.length > 0 && (
                        <ChevronDown
                          size={12}
                          className={`transition-transform duration-200 ${
                            mobileExpanded === mc.id ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </button>

                    {/* Subcategories expanded */}
                    <AnimatePresence>
                      {mobileExpanded === mc.id &&
                        mc.subcategories &&
                        mc.subcategories.length > 0 && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden pl-4 space-y-2 border-l border-neutral-200"
                          >
                            {mc.subcategories.map((sub) => (
                              <Link
                                key={sub.id}
                                href={`/albums?category=${sub.slug}`}
                                onClick={toggleMenu}
                                className="block font-lufga text-[11px] uppercase tracking-[0.15em] font-medium text-neutral-600 hover:text-black transition-colors py-0.5"
                              >
                                {sub.name}
                              </Link>
                            ))}
                            <Link
                              href={`/albums?main_category=${mc.slug}`}
                              onClick={toggleMenu}
                              className="block font-lufga text-[10px] uppercase tracking-[0.15em] font-semibold text-black hover:text-[#D4AF37] transition-colors py-0.5"
                            >
                              View All →
                            </Link>
                          </motion.div>
                        )}
                    </AnimatePresence>
                  </div>
                ))}

                <div className="h-[1px] w-full bg-neutral-200" />

                {/* Auth */}
                <div className="flex flex-col gap-4">
                  {isAuthenticated ? (
                    <>
                      <div className="px-1 py-1 border-b border-neutral-100 mb-1">
                        <p className="text-[8px] text-neutral-400 uppercase tracking-widest font-bold">Account</p>
                        <p className="text-[11px] font-semibold text-black truncate mt-0.5">{user?.full_name || user?.email}</p>
                      </div>
                      <Link
                        href="/account/orders"
                        onClick={toggleMenu}
                        className="font-lufga text-xs uppercase tracking-[0.2em] font-medium text-black"
                      >
                        My Orders
                      </Link>
                      {user?.is_staff && (
                        <Link
                          href="/admin"
                          onClick={toggleMenu}
                          className="font-lufga text-xs uppercase tracking-[0.2em] font-medium text-[#D4AF37]"
                        >
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          logout();
                          toggleMenu();
                        }}
                        className="text-left font-lufga text-xs uppercase tracking-[0.2em] font-medium text-red-500 cursor-pointer"
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <Link href="/login" onClick={toggleMenu}>
                      <Button variant="primary" className="w-full bg-black text-white hover:bg-neutral-800 transition-colors border-0">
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
