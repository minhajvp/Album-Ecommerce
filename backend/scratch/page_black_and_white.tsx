'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ChevronRight, Sparkles, Heart, Award, ArrowRight, Shield, Truck, Clock } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CardSkeleton } from '@/components/skeletons/Skeletons';
import { fadeIn, fadeUp, staggerContainer } from '@/components/animations/animations';
import { productService } from '@/services/productService';
import { Product } from '@/types/product';
import { getOptimizedCloudinaryUrl } from '@/lib/image';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFeatured() {
      try {
        setLoading(true);
        const data = await productService.getFeaturedProducts();
        setFeaturedProducts(data);
        setError(null);
      } catch (err) {
        console.error('Error fetching featured products:', err);
        setError('Unable to load featured collections at this time.');
      } finally {
        setLoading(false);
      }
    }
    fetchFeatured();
  }, []);

  return (
    <div className="w-full bg-white text-charcoal">
      {/* 1. Cinematic Luxury Dark Hero Section */}
      <section className="relative h-[95vh] w-full flex items-center justify-center overflow-hidden bg-charcoal">
        {/* Full-bleed high-res background image using Next.js Image */}
        <div className="absolute inset-0 overflow-hidden opacity-80">
          <Image
            src="/Herowhite.png"
            alt="Cinematic Q Albums Background"
            fill
            priority
            sizes="100vw"
            className="object-cover scale-100 animate-subtle-zoom"
          />
        </div>
        {/* Sleek luxury gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal/50 via-charcoal/25 to-charcoal/80" />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerContainer(0.2, 0.4)}
          className="luxury-container text-center relative z-10 space-y-8 px-4"
        >
          <motion.span
            variants={fadeUp(1.0, 0, 20)}
            className="font-sans text-[11px] uppercase tracking-[0.35em] font-semibold text-neutral-300"
          >
            Kuwait's Premier Handbound Wedding Album Studio
          </motion.span>

          <motion.h1
            variants={fadeUp(1.2, 0, 30)}
            className="font-poppins text-[42px] md:text-[72px] font-light text-white leading-tight max-w-5xl mx-auto tracking-wide"
          >
            Your Memories. <span className="italic font-normal text-neutral-100">Timelessly</span> Handcrafted.
          </motion.h1>

          <motion.p
            variants={fadeUp(1.4, 0, 20)}
            className="font-poppins text-sm md:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed tracking-wide font-light"
          >
            Luxury handbound albums, crafted with meticulous care for your most precious moments. Individually bound in fine Italian silks and museum-grade archival sheets to guard your wedding legacy forever.
          </motion.p>

          <motion.div variants={fadeUp(1.6, 0, 20)} className="pt-6 flex justify-center gap-6 flex-col sm:flex-row max-w-xs sm:max-w-none mx-auto">
            <Link href="/albums">
              <Button variant="primary" size="lg" className="w-full rounded-lg sm:w-auto px-10 bg-white text-charcoal hover:bg-neutral-100 border border-white">
                Explore Albums
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg" className="w-full rounded-lg sm:w-auto px-10 border-white/30 text-white hover:bg-white hover:text-charcoal bg-transparent transition-all duration-300">
                How It Works
              </Button>
            </a>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-10 flex flex-col items-center gap-2">
          <span className="font-sans text-[9px] uppercase tracking-[0.25em] text-neutral-400">Scroll to discover</span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            className="w-1 h-3 rounded-full bg-white/70"
          />
        </div>
      </section>

      {/* 2. Horizontal Highlight Banner */}
      <section className="bg-white border-y border-neutral-100 py-12">
        <div className="luxury-container">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-4 divide-y md:divide-y-0 md:divide-x divide-neutral-100">
            <div className="flex flex-col items-center text-center px-6 space-y-2 py-4 md:py-0">
              <Award className="text-charcoal w-8 h-8 stroke-[1.25] mb-2" />
              <h4 className="font-poppins text-xs font-semibold uppercase tracking-wider text-charcoal">Premium Craftsmanship</h4>
              <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">Handcrafted albums using the finest Italian velvet and silk.</p>
            </div>

            <div className="flex flex-col items-center text-center px-6 space-y-2 pt-6 md:pt-0">
              <Shield className="text-charcoal w-8 h-8 stroke-[1.25] mb-2" />
              <h4 className="font-poppins text-xs font-semibold uppercase tracking-wider text-charcoal">Secure & Private</h4>
              <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">Your high-resolution wedding prints are safely stored and private.</p>
            </div>

            <div className="flex flex-col items-center text-center px-6 space-y-2 pt-6 md:pt-0">
              <Truck className="text-charcoal w-8 h-8 stroke-[1.25] mb-2" />
              <h4 className="font-poppins text-xs font-semibold uppercase tracking-wider text-charcoal">Handmade Delivery</h4>
              <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">Carefully packed and delivered directly to your door in Kuwait.</p>
            </div>

            <div className="flex flex-col items-center text-center px-6 space-y-2 pt-6 md:pt-0">
              <Clock className="text-charcoal w-8 h-8 stroke-[1.25] mb-2" />
              <h4 className="font-poppins text-xs font-semibold uppercase tracking-wider text-charcoal">Made for Generations</h4>
              <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">Acid-free archival pages that preserve layouts for a lifetime.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Albums Section */}
      <section className="py-24 bg-white">
        <div className="luxury-container space-y-16">
          <div className="text-center space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-neutral-400">
              Curated Heirlooms
            </span>
            <h2 className="font-poppins text-3xl md:text-[32px] font-light text-charcoal tracking-wide">
              Featured Luxury Albums
            </h2>
            <div className="w-16 h-[1px] bg-charcoal/20 mx-auto mt-4" />
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 xl:gap-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-[24px] border border-neutral-100 bg-white p-5 space-y-5 shadow-[0_8px_20px_rgba(0,0,0,0.01)]">
                  <div className="relative aspect-square w-full overflow-hidden rounded-[18px] bg-neutral-100 animate-pulse" />
                  <div className="space-y-3">
                    <div className="h-5 w-2/3 bg-neutral-100 rounded animate-pulse" />
                    <div className="h-3 w-1/3 bg-neutral-100 rounded animate-pulse" />
                    <div className="h-10 w-full bg-neutral-100 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12 border border-neutral-200 max-w-md mx-auto rounded-[24px] bg-white">
              <p className="text-xs text-neutral-500 font-sans tracking-wide mb-4">{error}</p>
              <Link href="/albums">
                <Button variant="outline" size="sm">Browse All Albums</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 xl:gap-8">
              {featuredProducts.map((product, idx) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link href={`/albums/${product.slug}/`} className="group block h-full">
                    <div className="h-full rounded-[24px] border border-neutral-200/80 bg-white p-5 shadow-[0_12px_30px_rgba(0,0,0,0.01)] transition-all duration-500 hover:border-charcoal hover:shadow-[0_20px_45px_rgba(0,0,0,0.04)] hover:-translate-y-2 transform flex flex-col justify-between">
                      <div>
                        {/* Image container with scale-on-hover & rounding */}
                        <div className="relative aspect-square w-full overflow-hidden bg-neutral-50 mb-5 rounded-[18px]">
                          <Image
                            src={getOptimizedCloudinaryUrl(product.cover_image, 600)}
                            alt={product.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition-transform duration-[1200ms] ease-[0.16, 1, 0.3, 1] group-hover:scale-[1.04]"
                          />
                          {idx === 0 && (
                            <div className="absolute top-3 right-3 z-10 bg-charcoal text-white px-2.5 py-1 rounded-full border border-white/10 shadow-sm">
                              <span className="font-sans text-[7px] font-bold tracking-[0.2em] uppercase flex items-center gap-1">
                                <Sparkles size={8} className="fill-white text-white" /> Bestseller
                              </span>
                            </div>
                          )}
                          {idx === 1 && (
                            <div className="absolute top-3 right-3 z-10 bg-white text-charcoal px-2.5 py-1 rounded-full border border-charcoal/20 shadow-sm">
                              <span className="font-sans text-[7px] font-bold tracking-[0.2em] uppercase flex items-center gap-1">
                                <Award size={8} className="text-charcoal" /> Signature
                              </span>
                            </div>
                          )}
                        </div>
                        {/* Card Content */}
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <h3 className="font-poppins text-[17px] font-medium tracking-tight text-charcoal group-hover:text-charcoal/70 transition-colors duration-300 line-clamp-1 leading-snug">
                              {product.title}
                            </h3>
                            <div className="flex items-center gap-1.5">
                              <span className="font-poppins text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Starting from</span>
                              <span className="font-poppins text-[13px] font-semibold text-charcoal">
                                KD {parseFloat(product.base_price).toFixed(3)}
                              </span>
                            </div>
                          </div>
                          <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light line-clamp-2 pt-1">
                            {product.short_description}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-neutral-100">
                        {product.specification && (
                          <div className="text-[9px] uppercase tracking-widest text-neutral-400 font-medium flex gap-2 flex-wrap items-center">
                            <span>{(product.specification.material_type || '').split(' (')[0]}</span>
                            <span className="text-neutral-300">•</span>
                            <span>{product.specification.album_size}</span>
                          </div>
                        )}
                        <div className="pt-3 flex items-center text-[10px] uppercase tracking-[0.2em] font-bold text-charcoal group-hover:text-neutral-600 transition-colors duration-300 gap-1.5">
                          <span>View Album</span>
                          <ArrowRight size={12} className="transform transition-transform group-hover:translate-x-1 duration-300 text-charcoal" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Craftsmanship Showcase Section */}
      <section className="py-24 bg-neutral-50 border-y border-neutral-200/50">
        <div className="luxury-container grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={fadeUp(0.8, 0, 30)}
            className="space-y-6"
          >
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-neutral-400">
              Masterclass Craftsmanship
            </span>
            <h2 className="font-poppins text-3xl md:text-[32px] font-light text-charcoal leading-tight">
              Honoring Every Handbound Seam & Monogram
            </h2>
            <p className="font-poppins text-[15px] text-neutral-600 leading-relaxed font-light">
              We believe a wedding album is not just a book, but a tactile archive of your most sacred promises. Every single piece is custom-designed and assembled inside our local studio, utilizing raw natural silk yarns and dense velvets to protect your memories.
            </p>
            <p className="font-poppins text-[15px] text-neutral-600 leading-relaxed font-light">
              We employ a specialized flat-lay seam process allowing panoramic photographic layouts to extend seamlessly across two pages with zero seam deformation or gutter loss. Our premium archival matte paper is completely acid-free, keeping colors perfectly rich for generations.
            </p>
            <div className="pt-4">
              <Link href="/about" className="inline-flex items-center gap-2 font-poppins text-[11px] uppercase tracking-widest font-semibold text-charcoal hover:text-neutral-500 transition-colors group">
                <span>Our Heritage Process</span>
                <ChevronRight size={14} className="transform transition-transform group-hover:translate-x-1 duration-300" />
              </Link>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="relative aspect-[3/4] bg-neutral-100 overflow-hidden border border-neutral-200">
                <Image
                  src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=600"
                  alt="Raw materials detail"
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover hover:scale-[1.03] transition-transform duration-750"
                />
              </div>
              <div className="relative aspect-square bg-neutral-100 overflow-hidden border border-neutral-200">
                <Image
                  src="https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=600"
                  alt="Custom monograms"
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover hover:scale-[1.03] transition-transform duration-750"
                />
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="relative aspect-square bg-neutral-100 overflow-hidden border border-neutral-200">
                <Image
                  src="https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=600"
                  alt="Binding workshop"
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover hover:scale-[1.03] transition-transform duration-750"
                />
              </div>
              <div className="relative aspect-[3/4] bg-neutral-100 overflow-hidden border border-neutral-200">
                <Image
                  src="https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=600"
                  alt="Finished luxury box packaging"
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover hover:scale-[1.03] transition-transform duration-750"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Editorial Process Steps Section */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="luxury-container space-y-20">
          <div className="text-center space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-neutral-400">
              The Journey
            </span>
            <h2 className="font-poppins text-3xl md:text-[32px] font-light text-charcoal tracking-wide">
              How Your Legacy Is Crafted
            </h2>
            <div className="w-16 h-[1px] bg-charcoal/20 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4 text-center md:text-left">
              <div className="font-poppins text-4xl text-neutral-200 font-light">01</div>
              <h3 className="font-poppins text-[18px] font-medium text-charcoal">Select Collection</h3>
              <p className="font-poppins text-[13px] text-neutral-500 leading-relaxed font-light">
                Browse our curated physical keepsakes. Select your ideal fabric (Raw Silk or Velvet), dimensions, page quantity, and custom gold monograms.
              </p>
            </div>

            <div className="space-y-4 text-center md:text-left">
              <div className="font-poppins text-4xl text-neutral-200 font-light">02</div>
              <h3 className="font-poppins text-[18px] font-medium text-charcoal">Secure Upload</h3>
              <p className="font-poppins text-[13px] text-neutral-500 leading-relaxed font-light">
                After purchasing, upload your wedding photographs through our encrypted client dashboard in high-resolution original format.
              </p>
            </div>

            <div className="space-y-4 text-center md:text-left">
              <div className="font-poppins text-4xl text-neutral-200 font-light">03</div>
              <h3 className="font-poppins text-[18px] font-medium text-charcoal">Studio Layout</h3>
              <p className="font-poppins text-[13px] text-neutral-500 leading-relaxed font-light">
                Our in-house design specialists analyze exposures and compose custom double-spread layouts, sharing a proof draft with you.
              </p>
            </div>

            <div className="space-y-4 text-center md:text-left">
              <div className="font-poppins text-4xl text-neutral-200 font-light">04</div>
              <h3 className="font-poppins text-[18px] font-medium text-charcoal">Handcrafted Delivery</h3>
              <p className="font-poppins text-[13px] text-neutral-500 leading-relaxed font-light">
                Your album is carefully hand-bound and packaged inside a signature archival presentation box, delivered securely to your home.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Testimonials Section */}
      <section className="py-24 bg-neutral-50 border-t border-neutral-200/50">
        <div className="luxury-container space-y-16">
          <div className="text-center space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-neutral-400">
              Studio Praise
            </span>
            <h2 className="font-poppins text-3xl md:text-[32px] font-light text-charcoal tracking-wide">
              Shared Wedding Whispers
            </h2>
            <div className="w-16 h-[1px] bg-charcoal/20 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <Card variant="glass" className="p-8 space-y-6 bg-white border border-neutral-200 shadow-[0_8px_30px_rgba(0,0,0,0.01)]">
              <div className="flex text-charcoal gap-1">
                {[...Array(5)].map((_, i) => (
                  <Sparkles key={i} size={12} className="fill-charcoal text-charcoal" />
                ))}
              </div>
              <p className="font-poppins text-sm text-neutral-600 leading-relaxed font-light italic">
                "Our Royal Heritage Silk Album in Champagne Gold is the most gorgeous physical object in our home. Flipping through the heavy lay-flat pages brings all the emotions of our wedding day back instantly. The local Sharq design specialists were incredibly responsive."
              </p>
              <div className="border-t border-neutral-100 pt-4">
                <h4 className="font-poppins text-sm font-medium text-charcoal">Fatimah & Faisal Al-Sabah</h4>
                <p className="font-poppins text-[9px] uppercase tracking-wider text-neutral-400">Kuwait City</p>
              </div>
            </Card>

            <Card variant="glass" className="p-8 space-y-6 bg-white border border-neutral-200 shadow-[0_8px_30px_rgba(0,0,0,0.01)]">
              <div className="flex text-charcoal gap-1">
                {[...Array(5)].map((_, i) => (
                  <Sparkles key={i} size={12} className="fill-charcoal text-charcoal" />
                ))}
              </div>
              <p className="font-poppins text-sm text-neutral-600 leading-relaxed font-light italic">
                "Q Albums surpassed all of our expectations. The French velvet texture has a deep, heavy luxurious feel that is unmatched by anything else we saw. Our original photography looks incredibly rich and crisp on their museum archival paper."
              </p>
              <div className="border-t border-neutral-100 pt-4">
                <h4 className="font-poppins text-sm font-medium text-charcoal">Lujain & Ahmed Al-Ghanim</h4>
                <p className="font-poppins text-[9px] uppercase tracking-wider text-neutral-400">Salwa, Kuwait</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Showcase */}
      <section className="py-24 bg-charcoal text-white relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-[140px]" />
        <div className="luxury-container text-center relative z-10 space-y-8">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] text-neutral-300 font-semibold">
            Bespoke Album Consultation
          </span>
          <h2 className="font-poppins text-3xl md:text-[32px] font-light leading-tight max-w-2xl mx-auto">
            Ready to Begin Crafting Your Personal Heirloom?
          </h2>
          <p className="font-poppins text-[13px] text-neutral-300 max-w-md mx-auto leading-relaxed font-light">
            Book a private visual consultation at our local studio in Sharq, or begin browsing our collections online today.
          </p>
          <div className="pt-4 flex justify-center gap-4">
            <Link href="/albums">
              <Button className="bg-white text-charcoal hover:bg-neutral-100 font-medium px-8 py-3 rounded-none border-0">
                View Collections
              </Button>
            </Link>
            <Link href="/contact">
              <Button className="border border-white/40 bg-transparent text-white hover:bg-white/10 font-medium px-8 py-3 rounded-none transition-all">
                Book Consultation
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
