'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ChevronLeft, ChevronRight, Check } from 'lucide-react';

import { productService } from '@/services/productService';
import { Product, Category } from '@/types/product';
import { getOptimizedCloudinaryUrl, getCategoryImageUrl } from '@/lib/image';

// Helper to retrieve beautiful cover descriptions for category listing grid
const getCategoryDescription = (name: string): string => {
  const nameLower = name.toLowerCase();
  if (nameLower.includes('leather')) {
    return 'Rich materials in deep tones for refined and lasting moments.';
  }
  if (nameLower.includes('linen')) {
    return 'Soft woven linen, crafted to preserve memories with timeless elegance.';
  }
  if (nameLower.includes('silk')) {
    return 'Raw natural silk yarns selected for their soft, iridescent lustre.';
  }
  if (nameLower.includes('velvet')) {
    return 'French velvet with thick laying panoramic lay-flat sheets.';
  }
  if (nameLower.includes('framed') || nameLower.includes('frame') || nameLower.includes('print')) {
    return 'Premium frames with archival prints for timeless display.';
  }
  return 'Artisanal handcrafted collections curated for generations of memories.';
};

// Helper to handle cover image fallbacks elegantly
const getCategoryCoverImage = (cat: Category): string => {
  if (cat.image) {
    return getCategoryImageUrl(cat.image);
  }
  
  const nameLower = cat.name.toLowerCase();
  if (nameLower.includes('leather')) {
    return 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=1200';
  }
  if (nameLower.includes('linen')) {
    return 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=1200';
  }
  if (nameLower.includes('silk')) {
    return 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200';
  }
  if (nameLower.includes('velvet')) {
    return 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=1200';
  }
  return 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=1200';
};

const TESTIMONIALS = [
  {
    quote: '"Our Silk Album is a masterpiece. The heavy lay-flat pages perfectly preserve the emotional depth of our royal wedding day."',
    name: 'Fatimah & Faisal Al-Sabah',
    place: 'Kuwait City'
  },
  {
    quote: '"Deep velvet texture, incomparable weight, and gorgeous gilded margins. It surpassed every single one of our expectations."',
    name: 'Lujain & Ahmed Al-Ghanim',
    place: 'Salwa, Kuwait'
  },
  {
    quote: '"An organic minimalist heirloom. Reliving our memories across the stitched seamless pages brings the day back instantly."',
    name: 'Mariam & Khalid Al-Matrouk',
    place: 'Sharq, Kuwait'
  },
  {
    quote: '"The hand-bound full-grain leather smells divine. The hot-stamped gold monogramming matches our wedding aesthetic flawlessly."',
    name: 'Nour & Mubarak Al-Kharafi',
    place: 'Dahiat Abdullah Al-Salem, Kuwait'
  },
  {
    quote: '"Absolutely exquisite! The linen texture is wonderfully organic, and the printing captures the true luminosity of our photography."',
    name: 'Danah & Yousef Al-Marzouq',
    place: 'Shuwaikh, Kuwait'
  },
  {
    quote: '"The crystal-glass finish cover is cinematic. It stands like a piece of high art in our living room, drawing compliments from everyone."',
    name: 'Reem & Bader Al-Fadhel',
    place: 'Bnaid Al-Gar, Kuwait'
  }
];

export default function HomePage() {
  const [heroProducts, setHeroProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [heroIndex, setHeroIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Testimonials sliding state
  const [testiIndex, setTestiIndex] = useState<number>(0);
  const [visibleCount, setVisibleCount] = useState<number>(3);
  const [isHovered, setIsHovered] = useState<boolean>(false);

  // Section 2 mobile lineup paging state
  const [sec2Index, setSec2Index] = useState<number>(0);

  const handlePrevSec2 = () => {
    setSec2Index((prev) => (prev - 1 + allProducts.length) % allProducts.length);
  };

  const handleNextSec2 = () => {
    setSec2Index((prev) => (prev + 1) % allProducts.length);
  };

  // Handle testimonials responsive count and boundaries
  useEffect(() => {
    const updateVisibleCount = () => {
      if (window.innerWidth < 768) {
        setVisibleCount(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };
    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  useEffect(() => {
    const maxIndex = TESTIMONIALS.length - visibleCount;
    if (testiIndex > maxIndex) {
      setTestiIndex(maxIndex);
    }
  }, [visibleCount, testiIndex]);

  // Testimonials auto-sliding logic (5000ms duration)
  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setTestiIndex((prev) => {
        const maxIndex = TESTIMONIALS.length - visibleCount;
        return prev >= maxIndex ? 0 : prev + 1;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, visibleCount]);

  const handlePrevTesti = () => {
    setTestiIndex((prev) => {
      const maxIndex = TESTIMONIALS.length - visibleCount;
      return prev === 0 ? maxIndex : prev - 1;
    });
  };

  const handleNextTesti = () => {
    setTestiIndex((prev) => {
      const maxIndex = TESTIMONIALS.length - visibleCount;
      return prev === maxIndex ? 0 : prev + 1;
    });
  };

  // Fetch all initial data in parallel to optimize initial load
  useEffect(() => {
    async function fetchHomeData() {
      try {
        setLoading(true);
        
        // Parallelized dynamic data fetching
        const [featuredData, productsResponse, categoriesList] = await Promise.all([
          productService.getFeaturedProducts(),
          productService.getProducts({ page_size: 100 } as any),
          productService.getCategories()
        ]);

        // 1. Process featured products
        setFeaturedProducts(featuredData.slice(0, 4));

        // 2. Process all products
        const productsList = productsResponse.results || [];
        setAllProducts(productsList);

        // 3. Process subcategories dynamically
        setCategories(Array.isArray(categoriesList) ? categoriesList : []);

        // 4. Filter hero products
        const heroFiltered = productsList.filter(p => p.show_in_hero);
        setHeroProducts(heroFiltered.length > 0 ? heroFiltered.slice(0, 4) : productsList.slice(0, 3));

        setError(null);
      } catch (err) {
        console.error('Error fetching landing page data:', err);
        setError('Unable to load our catalog at this time. Please verify your connection.');
      } finally {
        setLoading(false);
      }
    }
    
    fetchHomeData();
  }, []);

  // 5-second automatic sliding timer for the Hero Carousel
  useEffect(() => {
    if (heroProducts.length <= 1) return;
    
    const interval = setInterval(() => {
      setHeroIndex((prevIndex) => (prevIndex + 1) % heroProducts.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [heroProducts]);

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-white flex flex-col items-center justify-center space-y-6">
        <span className="font-lufga text-[11px] uppercase tracking-[0.3em] text-neutral-400 animate-pulse">
          Loading Q Albums Studio Experience...
        </span>
        <div className="w-16 h-[1px] bg-neutral-200 animate-pulse" />
      </div>
    );
  }

  const currentHeroProduct = heroProducts[heroIndex];

  // Limit display to exactly 4 products for screen fitting grids
  const displayLineupProducts = allProducts.slice(0, 4);

  return (
    <div className="w-full bg-white text-charcoal overflow-x-hidden font-lufga home-page-font">

      {/* ─── 1. HERO CAROUSEL SECTION (DYNAMIC) ─────────────────────────────────── */}
      <section className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden bg-black">
        {heroProducts.length > 0 && currentHeroProduct ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentHeroProduct.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full"
            >
              {/* Full quality cover background */}
              <Image
                src={currentHeroProduct.cover_image}
                alt={currentHeroProduct.title}
                fill
                priority
                sizes="100vw"
                className="object-cover opacity-50 grayscale hover:grayscale-0 transition-all duration-[2000ms] ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/80" />
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="absolute inset-0 bg-neutral-950" />
        )}

        {/* Hero Content Overlay */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-6 text-center flex flex-col items-center gap-8 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="flex items-center gap-2 text-white/50 tracking-[0.3em] text-[10px] uppercase font-semibold"
          >
            <span>Kuwait's Premier Handbound Studio</span>
          </motion.div>

          <AnimatePresence mode="wait">
            {currentHeroProduct && (
              <motion.div
                key={currentHeroProduct.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="space-y-6"
              >
                <h1 className="font-lufga font-light text-[48px] md:text-[84px] text-white leading-[1.1] tracking-tight">
                  {currentHeroProduct.title}
                </h1>
                
                <p className="text-[14px] md:text-[16px] text-white/60 max-w-2xl mx-auto font-light leading-relaxed tracking-wide">
                  {currentHeroProduct.short_description || 'Bespoke handbound luxury album designed for your sacred wedding memories.'}
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
                  {/* Learn More leads to product detail page */}
                  <Link href={`/albums/${currentHeroProduct.slug}/`}>
                    <button className="w-full sm:w-auto bg-white text-black text-[12px] uppercase tracking-[0.2em] font-semibold px-9 py-4 hover:bg-neutral-100 transition-colors duration-300 rounded-full">
                      Learn More
                    </button>
                  </Link>
                  {/* Buy now leads to the photo upload page */}
                  <Link href={`/albums/${currentHeroProduct.slug}/upload/`}>
                    <button className="w-full sm:w-auto border border-white/40 text-white text-[12px] uppercase tracking-[0.2em] font-semibold px-9 py-4 hover:border-white hover:bg-white/5 transition-all duration-300 rounded-full">
                      Buy Now
                    </button>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Carousel Slide Indicators */}
        {heroProducts.length > 1 && (
          <div className="absolute bottom-16 left-0 right-0 z-20 flex justify-center items-center gap-3">
            {heroProducts.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setHeroIndex(idx)}
                className={`h-[2px] transition-all duration-500 rounded-full ${
                  heroIndex === idx ? 'w-8 bg-white' : 'w-3 bg-white/20 hover:bg-white/40'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ─── 2. SECOND SECTION (PRODUCT SELECTOR LINEUP - FIGMA 552:130) ─────────── */}
      <motion.section 
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-white py-8 border-b border-neutral-100 flex items-center justify-center select-none"
      >
        <div className="w-full max-w-6xl mx-auto px-6">
          
          {/* Desktop & Tablet View: Full row matching exact styling */}
          <div className="hidden md:flex items-center justify-center gap-8 md:gap-14 overflow-x-auto py-2 no-scrollbar">
            {allProducts.map((product) => (
              <Link 
                key={product.id} 
                href={`/albums/${product.slug}/`}
                className="flex flex-col items-center gap-3.5 group text-center shrink-0"
              >
                {/* Micro-sized High-fidelity Circular Image */}
                <div className="relative w-12 h-12 md:w-[50px] md:h-[50px] rounded-full overflow-hidden border border-neutral-100 bg-neutral-50 shadow-sm transition-all duration-300 group-hover:scale-105">
                  <Image
                    src={getOptimizedCloudinaryUrl(product.cover_image, 200)}
                    alt={product.title}
                    fill
                    sizes="50px"
                    className="object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                  />
                </div>
                <span className="text-[10px] md:text-[11px] uppercase tracking-[0.18em] font-medium text-neutral-500 group-hover:text-black transition-colors duration-300">
                  {product.title}
                </span>
              </Link>
            ))}
          </div>

          {/* Mobile View: No slider scrollbar, clean navigation chevrons paging showing 2 products */}
          {allProducts.length > 0 && (
            <div className="flex md:hidden items-center justify-between w-full max-w-[340px] mx-auto py-2 gap-2">
              {/* Left paging chevron */}
              <button 
                onClick={handlePrevSec2}
                className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center bg-white text-black active:scale-95 transition-all duration-200 shrink-0"
                aria-label="Previous products"
              >
                <ChevronLeft className="w-4 h-4 text-black" strokeWidth={2} />
              </button>

              {/* Two products side-by-side with crossfade */}
              <div className="flex items-center gap-4 justify-center flex-1">
                {[0, 1].map((offset) => {
                  const productIndex = (sec2Index + offset) % allProducts.length;
                  const product = allProducts[productIndex];
                  if (!product) return null;
                  return (
                    <AnimatePresence key={offset} mode="wait">
                      <motion.div
                        key={`${product.id}-${offset}`}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="flex flex-col items-center shrink-0 w-[80px]"
                      >
                        <Link 
                          href={`/albums/${product.slug}/`}
                          className="flex flex-col items-center gap-2.5 text-center w-full"
                        >
                          <div className="relative w-12 h-12 rounded-full overflow-hidden border border-neutral-200 bg-neutral-50 shadow-sm">
                            <Image
                              src={getOptimizedCloudinaryUrl(product.cover_image, 200)}
                              alt={product.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <span className="text-[10px] uppercase tracking-[0.12em] font-semibold text-black truncate max-w-[80px] block">
                            {product.title}
                          </span>
                        </Link>
                      </motion.div>
                    </AnimatePresence>
                  );
                })}
              </div>

              {/* Right paging chevron */}
              <button 
                onClick={handleNextSec2}
                className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center bg-white text-black active:scale-95 transition-all duration-200 shrink-0"
                aria-label="Next products"
              >
                <ChevronRight className="w-4 h-4 text-black" strokeWidth={2} />
              </button>
            </div>
          )}

        </div>
      </motion.section>

      {/* ─── 3. THIRD SECTION (AIRPODS-STYLE STATIC GRID - FIGMA 552:56) ─────────── */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-white py-24 border-b border-neutral-100"
      >
        <div className="luxury-container space-y-16">
          <div className="text-center space-y-3">
            <span className="text-[10px] uppercase tracking-[0.25em] text-neutral-400 font-bold">Explore the Lineup </span>
            <h2 className="font-lufga text-3xl md:text-5xl font-bold text-charcoal tracking-tight ">The Album Collections</h2>
          </div>

          {/* Clean Responsive 4-Column Grid Fitting Exactly 4 Products (Monochrome Palette) */}
          {displayLineupProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {displayLineupProducts.map((product) => (
                <div 
                  key={product.id}
                  className="bg-white  rounded-[28px] overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.01)] transition-all duration-500 hover:shadow-[0_16px_40px_rgba(0,0,0,0.03)] hover:border-neutral-200 flex flex-col justify-between pb-4 space-y-6"
                >
                  {/* Card Image Frame */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-[20px] bg-neutral-50 border border-neutral-100">
                    <Image
                      src={getOptimizedCloudinaryUrl(product.cover_image, 600)}
                      alt={product.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover grayscale transition-transform duration-1200 group-hover:scale-103"
                    />
                  </div>

                  {/* Typography Content */}
                  <div className="space-y-4 text-center">
                    {product.specification?.material_type && (
                      <span className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold block">
                        {product.specification.material_type.split(' (')[0]}
                      </span>
                    )}
                    
                    <h3 className="font-lufga text-[20px] font-bold text-black leading-tight">
                      {product.title}
                    </h3>

                    <p className="text-[13px] text-neutral-500 leading-relaxed font-light line-clamp-3 max-w-[280px] mx-auto">
                      {product.short_description || 'Enwrapped in raw premium textiles, crafted seamlessly to house generations of wedding memories.'}
                    </p>
                    
                    {product.specification?.album_size && (
                      <p className="text-[11px] text-neutral-400 font-medium pt-1">
                        {product.specification.album_size} · Standard {product.specification.number_of_pages || 40} Pages
                      </p>
                    )}
                  </div>

                  {/* Monochrome Action Buttons */}
                  <div className="flex items-center justify-center gap-4 pt-2">
                    <Link href={`/albums/${product.slug}/`}>
                      <button className="bg-black text-white text-[12px] uppercase tracking-[0.18em] font-semibold px-6 py-3 rounded-full hover:bg-neutral-800 transition-colors duration-300">
                        Learn More
                      </button>
                    </Link>
                    <Link href={`/albums/${product.slug}/upload/`}>
                      <button className="border border-black text-black text-[12px] uppercase tracking-[0.18em] font-semibold px-6 py-3 rounded-full hover:bg-black hover:text-white transition-all duration-300">
                        Buy
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border border-dashed border-neutral-200 text-xs text-neutral-400 font-light rounded-3xl">
              No active products detected inside our catalog database.
            </div>
          )}
        </div>
      </motion.section>

      {/* ─── 4. "GET TO KNOW US" FIGMA DESIGN LISTITEM CARDS (FIGMA 552:109) ─────── */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
        className="bg-white py-28 border-b border-neutral-100"
      >
        <div className="luxury-container space-y-16">
          <div className="text-center space-y-3">
            <span className="text-[10px] uppercase tracking-[0.25em] text-neutral-400 font-bold">The Heritage</span>
            <h2 className="font-lufga text-3xl md:text-4xl font-bold text-charcoal tracking-tight">Handcrafted with Meticulous Care</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                img: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
                subtitle: 'Crafted by hand. Protected at every step.',
                title: 'Where Privacy Meets Craftsmanship.'
              },
              {
                img: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=800&auto=format&fit=crop',
                subtitle: 'Crafted by hand. Protected at every step.',
                title: 'Fine Art Archival Materials.'
              },
              {
                img: 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=800&auto=format&fit=crop',
                subtitle: 'Crafted by hand. Protected at every step.',
                title: 'Bespoke Premium Layouts.'
              }
            ].map((card, idx) => (
              <div 
                key={idx} 
                className="group relative overflow-hidden bg-black border border-neutral-800 rounded-[20px] h-[500px] shadow-lg transition-transform duration-500 hover:scale-[1.01]"
              >
                {/* Full Card Background Image */}
                <Image
                  src={card.img}
                  alt={card.title}
                  fill
                  sizes="(max-width: 768px) 80vw, 20vw"
                  className="object-cover opacity-90  group-hover:grayscale-0 transition-all duration-[1200ms]"
                />
                
                {/* Header Semi-Transparent Black Overlay (Figma Rectangle 21 at y:0, height:200px) */}
                <div className="absolute top-0 left-0 right-0 h-[200px] bg-gradient-to-b from-black/85 via-black/60 to-transparent p-8 flex flex-col justify-start text-left z-20">
                  <span className="text-[#f5f5f7] font-lufga text-[15px] font-normal leading-tight opacity-90">
                    {card.subtitle}
                  </span>
                  <h3 className="text-white font-lufga text-[26px] font-bold tracking-tight leading-tight mt-2.5">
                    {card.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* ─── 5. FIGMA PROCESS TIMELINE (GROUP 44 - FIGMA 552:253) ─────────────── */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-white py-28 border-b border-neutral-100"
      >
        <div className="luxury-container space-y-16">
          {/* Dynamic/Cinematic Header */}
          <div className="text-center space-y-3">
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] font-bold">The Process</span>
            <h2 className="font-lufga text-3xl md:text-4xl font-bold text-black tracking-tight">How Your Legacy Is Handcrafted</h2>
          </div>

          {/* Grid containing the 4 steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-12 gap-y-16 justify-items-center">
            {[
              {
                title: 'Select Collection',
                desc: 'Choose your fabric, size, pages, and custom details.',
                link: '/albums/'
              },
              {
                title: 'Secure Upload',
                desc: 'Securely upload print-resolution photographs via your private suite.',
                link: '/albums/'
              },
              {
                title: 'Studio Layout',
                desc: 'Master artisans design, print, and handbound lay-flat panoramic sheets.',
                link: '/albums/'
              },
              {
                title: 'Delivered to You',
                desc: 'Your physical premium wedding album delivered straight to your door.',
                link: '/albums/'
              }
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col items-center text-center group max-w-[216px]">
                {/* High-fidelity Vector Icon Frame (Exactly 100x101 px as per Figma bounds) */}
                <div className="relative w-[100px] h-[101px] transition-transform duration-500 group-hover:scale-[1.03] select-none">
                  <Image
                    src="/process_icon.svg"
                    alt={step.title}
                    fill
                    className="object-contain grayscale opacity-90 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500"
                  />
                </div>

                {/* Step Info Group */}
                <div className="mt-2.5 flex flex-col items-center">
                  <h3 className="font-lufga text-[16px] font-bold text-[#1f1f1f] tracking-tight group-hover:text-[#D4AF37] transition-colors duration-300">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] text-neutral-500 leading-relaxed font-light max-w-[200px]">
                    {step.desc}
                  </p>
                </div>

                {/* Micro-interaction Text Link */}
                <Link 
                  href={step.link}
                  className="mt-3.5 inline-flex items-center gap-1.5 text-[14px] text-black font-semibold tracking-wide hover:text-[#D4AF37] transition-colors duration-300 group/link"
                >
                  <span>Learn more</span>
                  <span className="transform translate-y-[0.5px] transition-transform duration-300 group-hover/link:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* ─── 6. FIGMA CATEGORY LISTING GRID (GROUP 552:193) ───────────────────── */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
        className="bg-white py-28 border-b border-neutral-100"
      >
        <div className="luxury-container space-y-16">
          <div className="text-center space-y-3">
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] font-bold">The Collections</span>
            <h2 className="font-lufga text-3xl md:text-4xl font-bold text-black tracking-tight">Impeccable Material Selection</h2>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-[1300px] mx-auto">
              {categories.map((cat) => {
                const coverImage = getCategoryCoverImage(cat);
                const desc = getCategoryDescription(cat.name);
                return (
                  <div 
                    key={cat.id} 
                    className="group relative overflow-hidden rounded-[19px] h-[540px] shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-transform duration-500 hover:scale-[1.005]"
                  >
                    {/* Full Card Background Image */}
                    <Image
                      src={coverImage}
                      alt={cat.name}
                      fill
                      unoptimized={coverImage.includes('127.0.0.1') || coverImage.includes('localhost') || coverImage.includes('trycloudflare.com')}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-[1200ms] group-hover:scale-103"
                    />
                    
                    {/* Dark Gradient Overlay for optimal contrast */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/10 to-black/70 z-10" />

                    {/* Top-Left Heading and Subtitle Group (Positioned exactly at x=26, y=24 in Figma card scale) */}
                    <div className="absolute top-8 left-8 z-20 max-w-[450px] text-left space-y-2">
                      <h3 className="text-white font-lufga text-[32px] md:text-[38.9px] font-bold leading-[1.1] tracking-tight">
                        {cat.name}
                      </h3>
                      <p className="text-white/90 font-lufga text-[16px] md:text-[21px] font-normal leading-[1.25] tracking-wide max-w-[380px]">
                        {desc}
                      </p>
                    </div>

                    {/* Bottom-Right Buttons group (Aligned exactly at y=488 in Figma card scale) */}
                    <div className="absolute bottom-6 right-6 md:bottom-8 md:right-8 z-20 flex items-center gap-3.5">
                      <Link href={`/albums?category=${cat.slug}`}>
                        <button className="bg-white text-black text-[14px] font-normal px-5 h-9 rounded-full hover:bg-neutral-100 transition-colors flex items-center justify-center font-lufga tracking-wide">
                          Learn more
                        </button>
                      </Link>
                      <Link href={`/albums?category=${cat.slug}&buy=true`}>
                        <button className="border border-white text-white text-[14px] font-normal px-6 h-9 rounded-full hover:bg-white hover:text-black transition-all flex items-center justify-center font-lufga tracking-wide">
                          Buy
                        </button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 border border-dashed border-neutral-200 max-w-md mx-auto text-xs text-neutral-400 font-light rounded-3xl bg-white">
              No material collections configured in the studio yet.
            </div>
          )}
        </div>
      </motion.section>


      {/* ─── 7. FEATURED PRODUCTS EDITORIAL GRID (DB-CONNECTED) ───────────────── */}
      

      {/* ─── 7. CUSTOMER TESTIMONIALS CARDS (AUTO-SLIDING CAROUSEL) ──────────── */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="bg-white py-28 border-b border-neutral-100 select-none"
      >
        <div className="luxury-container space-y-16">
          
          {/* Header Row: Title left, arrows right */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="text-left space-y-3">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] font-bold">Client Stories</span>
              <h2 className="font-lufga text-3xl md:text-4xl font-bold text-black tracking-tight leading-tight">
                Get to know Our customers.
              </h2>
            </div>
            
            {/* Custom high-fashion pagination chevrons */}
            <div className="flex items-center gap-3 shrink-0 self-start md:self-end">
              <button 
                onClick={handlePrevTesti}
                className="w-12 h-12 rounded-full border border-neutral-200 flex items-center justify-center bg-white text-black hover:bg-neutral-50 active:scale-95 transition-all duration-300"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="w-5 h-5 text-black" strokeWidth={1.5} />
              </button>
              <button 
                onClick={handleNextTesti}
                className="w-12 h-12 rounded-full border border-neutral-200 flex items-center justify-center bg-white text-black hover:bg-neutral-50 active:scale-95 transition-all duration-300"
                aria-label="Next testimonial"
              >
                <ChevronRight className="w-5 h-5 text-black" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Sliding Carousels Viewport */}
          <div 
            className="relative overflow-hidden w-full py-4"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <motion.div 
              className="flex gap-6"
              animate={{ x: `-${testiIndex * (100 / visibleCount)}%` }}
              transition={{ type: "spring", stiffness: 180, damping: 25 }}
              style={{
                width: "100%",
              }}
            >
              {TESTIMONIALS.map((test, idx) => (
                <div 
                  key={idx}
                  className="shrink-0 w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] bg-white border border-[#C1BDBB] rounded-[20px] py-7 px-8 flex flex-col justify-between min-h-[250px] shadow-[0_8px_30px_rgba(0,0,0,0.01)] transition-all duration-500 hover:shadow-[0_12px_40px_rgba(0,0,0,0.04)]"
                >
                  <div className="space-y-4">
                    {/* Star Rating (5 Solid Black Stars from Figma design) */}
                    <div className="flex gap-1.5">
                      {[...Array(5)].map((_, i) => (
                        <svg key={i} width="22.58" height="22.58" viewBox="0 0 24 24" fill="currentColor" className="text-black shrink-0">
                          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                        </svg>
                      ))}
                    </div>

                    {/* Client Identity with Verified Badge */}
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-lufga text-[20px] font-bold text-black tracking-tight leading-tight">
                        {test.name}
                      </h4>
                      {/* Verified Badge: checkmark inside solid black circular base */}
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-black text-white shrink-0">
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                      </span>
                    </div>

                    {/* Quote copy */}
                    <p className="text-[16px] leading-[22px] text-black/60 font-lufga font-normal text-left italic">
                      {test.quote}
                    </p>
                  </div>

                  {/* Localized place */}
                  <div className="mt-8 pt-4 border-t border-neutral-100 flex items-center justify-between text-neutral-400">
                    <span className="text-[10px] uppercase tracking-widest font-semibold text-[#D4AF37]">{test.place}</span>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Circular Pagination Dot Indicators */}
          <div className="flex justify-center items-center gap-2.5 mt-4">
            {[...Array(TESTIMONIALS.length - visibleCount + 1)].map((_, idx) => (
              <button
                key={idx}
                onClick={() => setTestiIndex(idx)}
                className={`h-2 transition-all duration-300 rounded-full ${
                  testiIndex === idx ? 'w-6 bg-black' : 'w-2 bg-neutral-200 hover:bg-neutral-300'
                }`}
                aria-label={`Go to testimonial slide ${idx + 1}`}
              />
            ))}
          </div>

        </div>
      </motion.section>

      {/* ─── 8. NEWSLETTER STAY UP TO DATE SIGNUP (STATIC) ─────────────────────── */}
      <motion.section 
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="bg-white py-24"
      >
        <div className="luxury-container">
          <div className="bg-charcoal text-white rounded-[32px] p-8 md:p-16 flex flex-col lg:flex-row items-center justify-between gap-12 shadow-[0_24px_80px_rgba(0,0,0,0.08)]">
            <div className="space-y-4 max-w-xl text-left">
              <span className="text-[9px] uppercase tracking-[0.25em] text-gold font-bold">Studio Bulletins</span>
              <h2 className="font-lufga text-3xl font-light leading-tight tracking-tight">Stay Up-to-Date on Core Offers</h2>
              <p className="text-xs text-neutral-400 font-light leading-relaxed">
                Receive private access to handcrafting timelines, heirloom catalog upgrades, and exclusive wedding consulting windows in sharq.
              </p>
            </div>
            
            <form onSubmit={(e) => e.preventDefault()} className="w-full lg:max-w-md flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                placeholder="Enter your customer email"
                required
                className="w-full bg-[#1C1C1C] border border-neutral-800 text-white rounded-xl px-5 py-4 text-xs font-light tracking-wide focus:outline-none focus:border-gold transition-colors duration-300"
              />
              <button
                type="submit"
                className="bg-white text-black hover:bg-neutral-100 text-xs font-semibold uppercase tracking-widest px-8 py-4 transition-colors duration-300 shrink-0 rounded-xl"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
