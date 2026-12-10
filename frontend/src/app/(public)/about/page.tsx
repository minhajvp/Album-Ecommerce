'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, BookOpen, Layers, Heart, Award } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { fadeIn, fadeUp, staggerContainer } from '@/components/animations/animations';

export default function AboutPage() {
  return (
    <div className="w-full bg-[#F9F6F0] text-charcoal min-h-screen py-16 md:py-24">
      <div className="luxury-container px-4 space-y-24">
        
        {/* Section 1: Hero Header */}
        <motion.div 
          variants={staggerContainer(0.15, 0.1)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center space-y-6 max-w-3xl mx-auto pt-6"
        >
          <motion.div variants={fadeUp(0.8, 0, 15)} className="inline-flex items-center gap-2">
            <span className="h-[1px] w-8 bg-[#BA9A73]/60"></span>
            <span className="font-poppins text-[11px] uppercase tracking-[0.25em] font-semibold text-[#BA9A73]">
              The Heirloom House
            </span>
            <span className="h-[1px] w-8 bg-[#BA9A73]/60"></span>
          </motion.div>
          
          <motion.h1 
            variants={fadeUp(1.0, 0.15, 20)}
            className="font-poppins text-4xl md:text-[54px] font-extralight tracking-wide text-charcoal leading-none"
          >
            Crafting Legacy <br className="hidden sm:inline" />
            <span className="font-medium text-[#BA9A73]">For Your Eternity</span>
          </motion.h1>

          <motion.p 
            variants={fadeUp(1.2, 0.3, 15)}
            className="font-poppins text-sm md:text-base text-neutral-500 font-light leading-relaxed max-w-xl mx-auto"
          >
            Based in the heart of Sharq, Kuwait, Q Albums preserves your most sacred wedding memories inside masterfully handcrafted physical books.
          </motion.p>
        </motion.div>

        {/* Section 2: Immersive Cinematic Image Panel */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-[300px] md:h-[500px] w-full overflow-hidden rounded-[32px] border border-[#E5DEC9]/40 shadow-[0_20px_50px_rgba(186,154,115,0.04)]"
        >
          <Image 
            src="https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1600" 
            alt="Handcrafted luxury wedding albums details"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center transform scale-100 hover:scale-102 transition-transform duration-[4000ms] ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/40 via-charcoal/5 to-transparent"></div>
          
          <div className="absolute bottom-8 left-8 md:bottom-12 md:left-12 text-white space-y-2">
            <span className="font-poppins text-[9px] md:text-[10px] uppercase tracking-[0.2em] font-bold text-[#BA9A73] bg-[#F9F6F0]/90 backdrop-blur-md px-3 py-1 rounded-full">
              Bespoke Studio • Sharq, Kuwait
            </span>
            <p className="font-poppins text-lg md:text-2xl font-light tracking-wide drop-shadow-sm max-w-md">
              A sensory connection to the moments that defined your tomorrow.
            </p>
          </div>
        </motion.div>

        {/* Section 3: Two-Column Philosophy Block */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Column 1: Editorial Portrait Image */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-[3/4] w-full max-w-md mx-auto overflow-hidden rounded-[24px] border border-[#E5DEC9]/30"
          >
            <Image 
              src="https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800" 
              alt="Artisanal silk album binding raw textures"
              fill
              sizes="(max-width: 768px) 100vw, 450px"
              className="object-cover"
            />
          </motion.div>

          {/* Column 2: Emotional Narrative */}
          <motion.div 
            variants={staggerContainer(0.12, 0.1)}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <motion.div variants={fadeUp(0.8, 0, 10)} className="flex items-center gap-1.5 text-[#BA9A73]">
                <Sparkles size={14} className="fill-[#BA9A73]/20" />
                <span className="font-poppins text-[10px] uppercase tracking-widest font-bold">
                  Our Philosophy
                </span>
              </motion.div>
              
              <motion.h2 
                variants={fadeUp(1.0, 0.1, 15)}
                className="font-poppins text-2xl md:text-3xl font-light tracking-wide text-charcoal leading-snug"
              >
                We believe digital screens fail to honor the grandeur of your wedding vow.
              </motion.h2>
            </div>

            <motion.div 
              variants={fadeUp(1.2, 0.2, 15)}
              className="space-y-6 font-poppins text-xs md:text-sm text-neutral-500 font-light leading-relaxed"
            >
              <p>
                In a modern digital era, photographs are easily lost inside clouds, forgotten feeds, and glowing rectangles. Q Albums was created as a premium design house in Sharq dedicated to restoring emotional weight, substance, and high-fidelity texture to your core milestones.
              </p>
              <p>
                Every single custom album is individually mapped, hand-pressed, and bound using centuries-old techniques refined with premium materials. Wrapped in raw Italian silk, sumptuous French velvet, or organic Belgian linen, our albums offer a truly physical, cinematic weight that you can feel.
              </p>
              <p className="border-l-2 border-[#BA9A73] pl-4 text-[#BA9A73] font-medium italic">
                &ldquo;A wedding photo becomes a true heirloom only when it is bounded to a solid spine and touched by human hands.&rdquo;
              </p>
            </motion.div>

            <motion.div variants={fadeUp(1.4, 0.35, 10)} className="pt-2">
              <Link href="/albums">
                <Button variant="primary" className="rounded-lg bg-charcoal text-white hover:bg-neutral-800 font-poppins text-xs tracking-widest uppercase py-6 px-8 flex items-center gap-2 group">
                  <span>Explore Heirloom Catalog</span>
                  <ArrowRight size={14} className="transform group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Section 4: Dynamic Pillars Grid */}
        <div className="space-y-12">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center space-y-2 max-w-xl mx-auto"
          >
            <span className="font-poppins text-[10px] uppercase tracking-widest font-bold text-[#BA9A73]">
              Uncompromising Quality
            </span>
            <h2 className="font-poppins text-2xl md:text-3xl font-light text-charcoal">
              Handcrafted Architectural Details
            </h2>
            <p className="font-poppins text-[13px] text-neutral-400 font-light">
              Every detail is engineered with archival materials meant to outlast lifetimes.
            </p>
          </motion.div>

          <motion.div 
            variants={staggerContainer(0.08, 0.1)}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {/* Pillar 1 */}
            <motion.div 
              variants={fadeUp(1.0, 0, 15)}
              className="bg-white border border-[#E5DEC9]/30 p-8 rounded-[24px] space-y-6 hover:shadow-[0_15px_30px_rgba(186,154,115,0.04)] hover:border-[#BA9A73]/30 transition-all duration-500"
            >
              <div className="w-10 h-10 rounded-full bg-[#F9F6F0] flex items-center justify-center text-[#BA9A73]">
                <BookOpen size={16} className="stroke-[1.5]" />
              </div>
              <div className="space-y-2">
                <h3 className="font-poppins text-base font-semibold text-charcoal">Artisanal Bindings</h3>
                <p className="font-poppins text-[12px] text-neutral-500 leading-relaxed font-light">
                  Hand-bound by bookbinders using premium, thick Italian Silk, Belgian Linen, and soft Velvet fabrics.
                </p>
              </div>
            </motion.div>

            {/* Pillar 2 */}
            <motion.div 
              variants={fadeUp(1.0, 0.1, 15)}
              className="bg-white border border-[#E5DEC9]/30 p-8 rounded-[24px] space-y-6 hover:shadow-[0_15px_30px_rgba(186,154,115,0.04)] hover:border-[#BA9A73]/30 transition-all duration-500"
            >
              <div className="w-10 h-10 rounded-full bg-[#F9F6F0] flex items-center justify-center text-[#BA9A73]">
                <Layers size={16} className="stroke-[1.5]" />
              </div>
              <div className="space-y-2">
                <h3 className="font-poppins text-base font-semibold text-charcoal">Lay-Flat Precision</h3>
                <p className="font-poppins text-[12px] text-neutral-500 leading-relaxed font-light">
                  Allows seamless full-spread panoramic prints with absolute zero gutter loss or image cutting.
                </p>
              </div>
            </motion.div>

            {/* Pillar 3 */}
            <motion.div 
              variants={fadeUp(1.0, 0.2, 15)}
              className="bg-white border border-[#E5DEC9]/30 p-8 rounded-[24px] space-y-6 hover:shadow-[0_15px_30px_rgba(186,154,115,0.04)] hover:border-[#BA9A73]/30 transition-all duration-500"
            >
              <div className="w-10 h-10 rounded-full bg-[#F9F6F0] flex items-center justify-center text-[#BA9A73]">
                <Award size={16} className="stroke-[1.5]" />
              </div>
              <div className="space-y-2">
                <h3 className="font-poppins text-base font-semibold text-charcoal">Museum Fine-Art</h3>
                <p className="font-poppins text-[12px] text-neutral-500 leading-relaxed font-light">
                  Archival matte fine-art papers (230gsm+) featuring certified organic coating shields for longevity.
                </p>
              </div>
            </motion.div>

            {/* Pillar 4 */}
            <motion.div 
              variants={fadeUp(1.0, 0.3, 15)}
              className="bg-white border border-[#E5DEC9]/30 p-8 rounded-[24px] space-y-6 hover:shadow-[0_15px_30px_rgba(186,154,115,0.04)] hover:border-[#BA9A73]/30 transition-all duration-500"
            >
              <div className="w-10 h-10 rounded-full bg-[#F9F6F0] flex items-center justify-center text-[#BA9A73]">
                <Heart size={16} className="stroke-[1.5]" />
              </div>
              <div className="space-y-2">
                <h3 className="font-poppins text-base font-semibold text-charcoal">Emotional Customization</h3>
                <p className="font-poppins text-[12px] text-neutral-500 leading-relaxed font-light">
                  Tailor options, custom sizes, pages, gold-gilding edges, and complete post-purchase high-res photo uploads.
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Section 5: Signature CTA Banner */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
          className="border border-[#BA9A73]/20 bg-white/70 backdrop-blur-md p-12 md:p-20 rounded-[32px] text-center space-y-8 max-w-4xl mx-auto shadow-sm"
        >
          <div className="space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-bold text-[#BA9A73]">
              Bespoke Consultations
            </span>
            <h2 className="font-poppins text-3xl md:text-4xl font-light text-charcoal leading-tight">
              Ready to create your family masterpiece?
            </h2>
            <p className="font-poppins text-[13px] md:text-[14px] text-neutral-500 font-light max-w-lg mx-auto leading-relaxed">
              Order your handcrafted physical wedding album frame today, then upload your high-resolution photographs to print whenever you are ready.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/albums" className="w-full sm:w-auto">
              <Button variant="primary" size="lg" className="w-full sm:w-auto rounded-lg font-poppins text-xs uppercase tracking-widest bg-charcoal text-white hover:bg-neutral-800 py-6 px-10">
                Explore Collections
              </Button>
            </Link>
            <Link href="/#footer" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-lg font-poppins text-xs uppercase tracking-widest border-[#BA9A73]/40 text-[#BA9A73] hover:bg-[#BA9A73]/5 py-6 px-10">
                Contact Studio
              </Button>
            </Link>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
