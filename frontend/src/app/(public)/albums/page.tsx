'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, ArrowRight, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/skeletons/Skeletons';
import { fadeIn, fadeUp, staggerContainer } from '@/components/animations/animations';
import { productService } from '@/services/productService';
import { Product, Category } from '@/types/product';
import { getOptimizedCloudinaryUrl } from '@/lib/image';

function AlbumsPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Toggle States
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [material, setMaterial] = useState<string>('');
  const [size, setSize] = useState<string>('');
  const [ordering, setOrdering] = useState<string>('-created_at');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Fetch helper
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        search: search || undefined,
        material: material || undefined,
        size: size || undefined,
        category: category || undefined,
        ordering: ordering || undefined,
        page,
      };
      
      const response = await productService.getProducts(params);
      setProducts(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / 12));
      setError(null);
    } catch (err) {
      console.error('Error fetching catalog products:', err);
      setError('Unable to load our album collections. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, material, size, category, ordering, page]);

  // Load categories list
  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await productService.getCategories();
        setCategories(data);
      } catch (err) {
        console.error('Failed to load filter categories:', err);
      }
    }
    loadCategories();
  }, []);

  // Hydrate category filter state from browser query parameters
  useEffect(() => {
    if (categoryParam) {
      setCategory(categoryParam);
      setShowFilters(true);
    } else {
      setCategory('');
    }
  }, [categoryParam]);

  useEffect(() => {
    setPage(1);
  }, [search, material, size, category, ordering]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setMaterial('');
    setSize('');
    setOrdering('-created_at');
    setPage(1);
  };

  // Check custom slug-based badges
  const getBadgeText = (product: Product): string | null => {
    const titleLower = product.title.toLowerCase();
    const slugLower = product.slug.toLowerCase();
    if (titleLower.includes('signature') || slugLower.includes('signature')) {
      return 'Bestseller';
    }
    if (titleLower.includes('luxe') || slugLower.includes('luxe') || product.is_featured) {
      return 'Premium';
    }
    return null;
  };

  return (
    <div className="w-full bg-[#F9F6F0] text-charcoal min-h-screen py-16 md:py-24">
      <div className="luxury-container px-4 space-y-12">
        
        {/* Editorial Page Header & Collapsible Toggle */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pb-6 border-b border-[#E5DEC9]/30">
          <div className="space-y-3">
            <h1 className="font-poppins text-4xl md:text-[50px] font-light tracking-wide text-charcoal leading-none">
              Our Albums
            </h1>
            <p className="font-poppins text-[13px] md:text-[14px] text-neutral-500 font-light">
              Choose from our signature collection of luxury albums.
            </p>
          </div>

          {/* Luxury Collapsible Filter Trigger */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-2 text-[10px] md:text-[11px] font-sans uppercase font-bold tracking-[0.15em] text-[#BA9A73] hover:text-[#A8875E] transition-colors cursor-pointer px-5 py-2.5 border border-[#BA9A73]/20 hover:border-[#BA9A73]/60 rounded-lg bg-white/70 backdrop-blur-md shadow-sm self-start md:self-auto"
          >
            <SlidersHorizontal size={12} className="stroke-[2.5]" />
            <span>{showFilters ? 'Hide Filters' : 'Filter & Search'}</span>
          </button>
        </div>

        {/* Collapsible Search, Sort, and Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0, y: -10 }}
              animate={{ height: 'auto', opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="border border-[#E5DEC9]/40 bg-white/80 backdrop-blur-md p-6 rounded-2xl shadow-[0_4px_30px_rgba(28,28,28,0.02)] space-y-4 md:space-y-0 md:flex md:items-center md:justify-between md:gap-4">
                
                {/* Search input */}
                <div className="relative flex-grow max-w-md">
                  <Search size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search by collection title..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 text-xs font-sans bg-neutral-50/50 border border-[#E5DEC9]/40 rounded-lg focus:outline-none focus:border-[#BA9A73]/50 focus:bg-white transition-all duration-300"
                  />
                  {search && (
                    <button 
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-charcoal"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Filter Selection Panel */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* Category Select */}
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="text-xs font-sans bg-white border border-[#E5DEC9]/40 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-[#BA9A73]/50 cursor-pointer shadow-sm transition-all duration-300 animate-fade-in"
                  >
                    <option value="">All Collections</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>

                  {/* Fabric Select */}
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="text-xs font-sans bg-white border border-[#E5DEC9]/40 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-[#BA9A73]/50 cursor-pointer shadow-sm transition-all duration-300"
                  >
                    <option value="">All Fabrics</option>
                    <option value="Silk">Italian Silk</option>
                    <option value="Velvet">French Velvet</option>
                    <option value="Linen">Belgian Linen</option>
                  </select>

                  {/* Size Select */}
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="text-xs font-sans bg-white border border-[#E5DEC9]/40 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-[#BA9A73]/50 cursor-pointer shadow-sm transition-all duration-300"
                  >
                    <option value="">All Sizes</option>
                    <option value="12">12 x 12 inches</option>
                    <option value="14">10 x 14 inches</option>
                    <option value="8">8 x 8 inches</option>
                  </select>

                  {/* Ordering Select */}
                  <select
                    value={ordering}
                    onChange={(e) => setOrdering(e.target.value)}
                    className="text-xs font-sans bg-white border border-[#E5DEC9]/40 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-[#BA9A73]/50 cursor-pointer shadow-sm transition-all duration-300"
                  >
                    <option value="-created_at">Newest Arrivals</option>
                    <option value="base_price">Price: Low to High</option>
                    <option value="-base_price">Price: High to Low</option>
                  </select>

                  {/* Reset Filters */}
                  {(search || category || material || size || ordering !== '-created_at') && (
                    <button
                      onClick={handleResetFilters}
                      className="text-[10px] font-sans uppercase font-bold tracking-widest text-[#BA9A73] hover:text-[#A8875E] transition-colors px-2 py-2 flex items-center gap-1 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Products Listing grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(6)].map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-16 border border-[#E5DEC9]/30 max-w-md mx-auto bg-white p-8 rounded-[20px] shadow-sm">
            <p className="text-xs text-neutral-500 font-sans tracking-wide mb-6">{error}</p>
            <Button variant="primary" size="sm" onClick={fetchProducts} className="rounded-lg">
              Retry Load
            </Button>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-24 border border-[#E5DEC9]/20 bg-white/70 backdrop-blur-md space-y-6 rounded-[24px]">
            <div className="w-12 h-12 rounded-full bg-[#E5DEC9]/30 flex items-center justify-center text-[#BA9A73] mx-auto">
              <SlidersHorizontal size={16} />
            </div>
            <div className="space-y-2">
              <h3 className="font-poppins text-lg font-medium text-charcoal">No Matching Collections</h3>
              <p className="font-poppins text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
                We couldn't find any premium wedding albums that match your current search parameters.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleResetFilters} className="rounded-lg border-[#BA9A73]/30 hover:border-[#BA9A73]">
              Reset All Filters
            </Button>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Catalog Grid */}
            <motion.div 
              variants={staggerContainer(0.08, 0.05)}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
            >
              {products.map((product) => {
                const badgeText = getBadgeText(product);
                return (
                  <motion.div
                    key={product.id}
                    variants={fadeUp(0.6, 0, 20)}
                    className="group"
                  >
                    <Link href={`/albums/${product.slug}/`} className="block">
                      <div className="relative border border-[#E5DEC9]/30 bg-white p-2 rounded-[24px] overflow-hidden transition-all duration-500 hover:border-[#BA9A73]/30 hover:shadow-[0_15px_45px_rgba(186,154,115,0.08)] h-full flex flex-col">
                        
                        {/* Dynamic Bestseller/Premium gold badge overlay */}
                        {badgeText && (
                          <div className="absolute top-8 right-8 bg-[#BA9A73] text-white text-[9px] uppercase tracking-[0.15em] font-bold px-3 py-1.5 rounded-full z-20 shadow-sm">
                            {badgeText}
                          </div>
                        )}

                        {/* Image Panel */}
                        <div className="relative aspect-[1/1] w-full overflow-hidden bg-[#F9F6F0] rounded-[18px] mb-5">
                          <Image 
                            src={getOptimizedCloudinaryUrl(product.cover_image, 600)} 
                            alt={product.title}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover transition-transform duration-[1200ms] ease-[0.16, 1, 0.3, 1] group-hover:scale-105"
                            priority={product.is_featured}
                            placeholder="blur"
                            blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGMEU4Ii8+PC9zdmc+"
                          />
                        </div>

                        {/* Card Meta Content */}
                        <div className="space-y-4 flex-grow flex flex-col justify-between p-2">
                          <div className="space-y-2">
                            <h3 className="font-poppins text-[18px] md:text-[20px] font-medium text-charcoal group-hover:text-[#BA9A73] transition-colors duration-300 leading-snug">
                              {product.title}
                            </h3>
                            
                            {product.short_description && (
                              <p className="font-poppins text-[12px] text-neutral-500 font-light line-clamp-2 leading-relaxed">
                                {product.short_description}
                              </p>
                            )}

                            {product.specification && (
                              <div className="pt-3 border-t border-[#E5DEC9]/30 mt-3 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-poppins text-[#BA9A73] font-medium">
                                  {product.specification.album_size && (
                                    <span>{product.specification.album_size}</span>
                                  )}
                                  {product.specification.album_size && product.specification.number_of_pages && (
                                    <span className="text-neutral-300">•</span>
                                  )}
                                  {product.specification.number_of_pages && (
                                    <span>{product.specification.number_of_pages} Pages</span>
                                  )}
                                </div>
                                {product.specification.material_type && (
                                  <div className="text-[11px] font-poppins text-neutral-400 font-light truncate">
                                    {product.specification.material_type}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 flex items-center justify-between border-t border-[#E5DEC9]/20 mt-auto">
                            <span className="font-poppins text-sm font-semibold text-charcoal">
                              KWD {parseFloat(product.base_price).toFixed(3)}
                            </span>
                            <div className="flex items-center text-[10px] uppercase tracking-[0.2em] font-bold text-[#BA9A73] group-hover:text-[#A8875E] transition-colors duration-300 gap-1">
                              <span>Details</span>
                              <ArrowRight size={10} className="transform transition-transform group-hover:translate-x-1 duration-300" />
                            </div>
                          </div>
                        </div>

                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Pagination & Center Reset View Toggle */}
            <div className="flex flex-col items-center justify-center gap-6 pt-12 border-t border-[#E5DEC9]/20">
              
              {/* Reset to show all albums if filters are active */}
              {(search || category || material || size) && (
                <button
                  onClick={handleResetFilters}
                  className="border border-[#BA9A73]/30 hover:border-[#BA9A73] hover:bg-[#BA9A73]/5 text-charcoal font-sans text-xs tracking-[0.15em] uppercase font-semibold px-8 py-3.5 rounded-lg transition-all duration-300 cursor-pointer shadow-sm"
                >
                  View All Albums
                </button>
              )}

              {/* standard page indicators */}
              {totalPages > 1 && (
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    className="rounded-lg text-xs"
                  >
                    Previous
                  </Button>
                  <span className="font-sans text-xs text-neutral-500 font-light">
                    Page <span className="font-semibold text-charcoal">{page}</span> of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    className="rounded-lg text-xs"
                  >
                    Next
                  </Button>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AlbumsPage() {
  return (
    <Suspense fallback={
      <div className="w-full min-h-screen bg-[#F9F6F0] flex flex-col items-center justify-center space-y-4">
        <span className="font-poppins text-[11px] uppercase tracking-[0.3em] text-[#BA9A73] animate-pulse">Loading Albums Catalog...</span>
        <div className="w-12 h-[1px] bg-[#BA9A73]/30 animate-pulse" />
      </div>
    }>
      <AlbumsPageContent />
    </Suspense>
  );
}
