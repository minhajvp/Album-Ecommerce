'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  BookOpen, 
  FileText, 
  Layers, 
  Sparkles, 
  Star, 
  Heart, 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  ShoppingBag 
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/skeletons/Skeletons';
import { fadeIn, fadeUp, staggerContainer } from '@/components/animations/animations';
import { productService } from '@/services/productService';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { Product } from '@/types/product';
import { getOptimizedCloudinaryUrl } from '@/lib/image';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default function AlbumDetailPage({ params }: PageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Gallery slider states
  const [activeImage, setActiveImage] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);

  // Selection States matching mockup exactly
  const [selectedSize, setSelectedSize] = useState<string>('30x30 cm');
  const [selectedPages, setSelectedPages] = useState<number>(20);
  const [selectedColor, setSelectedColor] = useState<string>('');

  // Bottom Tabs State
  const [activeTab, setActiveTab] = useState<'description' | 'materials' | 'shipping' | 'care'>('description');

  // Success Feedback state
  const [isAdded, setIsAdded] = useState<boolean>(false);

  const { addItem } = useCartStore();

  useEffect(() => {
    async function loadProductData() {
      try {
        setLoading(true);
        const data = await productService.getProductBySlug(slug);
        setProduct(data);
        setError(null);

        // Gather all gallery images including cover image
        const imgList = [data.cover_image];
        if (data.gallery_images && data.gallery_images.length > 0) {
          const sortedGallery = [...data.gallery_images].sort((a, b) => a.display_order - b.display_order);
          sortedGallery.forEach(g => {
            if (g.image && !imgList.includes(g.image)) {
              imgList.push(g.image);
            }
          });
        }
        setImages(imgList.filter(Boolean));
        setActiveImage(imgList[0] || '');

        // Set pre-selected specifications if available
        if (data.size) {
          setSelectedSize(data.size);
        } else if (data.specification?.album_size) {
          setSelectedSize(data.specification.album_size);
        }
        if (data.min_pages) {
          setSelectedPages(data.min_pages);
        } else if (data.specification?.number_of_pages) {
          setSelectedPages(data.specification.number_of_pages);
        }

        if (data.colors && data.colors.length > 0) {
          setSelectedColor(data.colors[0].name);
        }

        // Fetch related products
        const catalog = await productService.getProducts({ page: 1 });
        const filtered = catalog.results
          .filter(p => p.id !== data.id && p.is_active)
          .slice(0, 3);
        setRelatedProducts(filtered);

        // Dynamic Document Title
        document.title = `${data.title} | Q Albums`;
      } catch (err) {
        console.error('Error fetching product detail:', err);
        setError('The premium collection you are looking for could not be loaded.');
      } finally {
        setLoading(false);
      }
    }

    loadProductData();
  }, [slug]);

  // Gallery slider handlers
  const handleNextImage = () => {
    if (images.length <= 1) return;
    const idx = images.indexOf(activeImage);
    if (idx > -1 && idx < images.length - 1) {
      setActiveImage(images[idx + 1]);
    } else {
      setActiveImage(images[0]);
    }
  };

  const handlePrevImage = () => {
    if (images.length <= 1) return;
    const idx = images.indexOf(activeImage);
    if (idx > 0) {
      setActiveImage(images[idx - 1]);
    } else {
      setActiveImage(images[images.length - 1]);
    }
  };

  // Add to Cart handler
  const handleAddToCart = () => {
    if (!product) return;
    addItem({
      productId: product.id,
      productTitle: product.title,
      productSlug: product.slug,
      coverImage: product.cover_image,
      basePrice: parseFloat(product.base_price),
      size: selectedSize,
      pages: `${selectedPages} Pages`,
      color: selectedColor || undefined
    });

    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 2500);
  };

  // Buy Now (Direct Upload & Purchase Single Flow)
  const handleBuyNow = () => {
    if (!product) return;
    const sizeParam = encodeURIComponent(selectedSize);
    const pagesParam = selectedPages;
    const colorParam = selectedColor ? encodeURIComponent(selectedColor) : '';
    const dest = `/albums/${product.slug}/upload?size=${sizeParam}&pages=${pagesParam}${colorParam ? `&color=${colorParam}` : ''}&flow=buy-now`;
    
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(dest)}`);
    } else {
      router.push(dest);
    }
  };

  if (loading) {
    return (
      <div className="w-full bg-[#F9F6F0] min-h-screen py-24">
        <div className="luxury-container px-4 grid grid-cols-1 lg:grid-cols-2 gap-16">
          <div className="space-y-4">
            <Skeleton variant="image" className="h-[450px] rounded-[24px]" />
            <div className="grid grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} variant="image" className="h-20 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <Skeleton variant="text" className="w-1/3 h-4" />
            <Skeleton variant="text" className="w-3/4 h-10" />
            <Skeleton variant="text" className="w-1/4 h-6" />
            <Skeleton variant="text" className="w-full h-24" />
            <div className="space-y-3 pt-6 border-t border-neutral-200">
              <Skeleton variant="text" className="w-full h-6" />
              <Skeleton variant="text" className="w-full h-6" />
              <Skeleton variant="text" className="w-full h-6" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full bg-[#F9F6F0] min-h-screen py-24 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-sm border border-[#E5DEC9]/30 bg-white p-8 rounded-[20px] shadow-sm">
          <p className="text-xs text-neutral-500 font-sans tracking-wide leading-relaxed">{error || 'Collection not found.'}</p>
          <Link href="/albums" className="inline-flex items-center gap-2 text-xs font-sans uppercase font-bold text-[#BA9A73]">
            <ArrowLeft size={14} />
            <span>Return to Collections</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F9F6F0] text-charcoal min-h-screen py-10">
      <div className="luxury-container px-4 space-y-12">
        
        {/* Navigation Breadcrumb */}
        <div>
          <Link href="/albums" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-bold text-neutral-400 hover:text-charcoal transition-colors group">
            <ArrowLeft size={12} className="transform transition-transform group-hover:-translate-x-1 duration-300" />
            <span>Back to Collections</span>
          </Link>
        </div>

        {/* Product Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          
          {/* Left Column: Interactive Cinematic Gallery */}
          <div className="lg:col-span-7 space-y-5">
            {/* Active Display Panel */}
            <div className="relative aspect-[4/3] w-full  overflow-hidden border border-[#E5DEC9]/20 bg-neutral-50 shadow-[0_8px_35px_rgba(28,28,28,0.02)] rounded-[24px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 w-full h-full"
                >
                  <Image
                    src={getOptimizedCloudinaryUrl(activeImage, 1200)}
                    alt={product.title}
                    fill
                    priority
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover"
                    placeholder="blur"
                    blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGMEU4Ii8+PC9zdmc+"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Thumbnail Selectors with arrows */}
            {images.length > 1 && (
              <div className="flex items-center gap-3">
                <button 
                  onClick={handlePrevImage}
                  className="w-8 h-8 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-400 hover:text-charcoal hover:border-neutral-400 transition-colors shadow-sm cursor-pointer shrink-0"
                >
                  <ChevronLeft size={16} />
                </button>
                
                <div className="grid grid-cols-4 gap-4 w-full">
                  {images.slice(0, 4).map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImage(img)}
                      className={`relative aspect-[4/3] overflow-hidden border transition-all duration-300 cursor-pointer rounded-xl ${
                        activeImage === img 
                          ? 'border-[#BA9A73] border-2 shadow-[0_4px_15px_rgba(186,154,115,0.15)] scale-[0.98]' 
                          : 'border-[#E5DEC9]/40 hover:border-[#BA9A73]/40'
                      }`}
                    >
                      <Image 
                        src={getOptimizedCloudinaryUrl(img, 300)} 
                        alt={`Thumbnail ${idx + 1}`} 
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 25vw, 15vw"
                        className="object-cover" 
                      />
                    </button>
                  ))}
                </div>

                <button 
                  onClick={handleNextImage}
                  className="w-8 h-8 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-400 hover:text-charcoal hover:border-neutral-400 transition-colors shadow-sm cursor-pointer shrink-0"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Collection Metadata & Specs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <h1 className="font-poppins text-[36px] md:text-[44px] font-light text-charcoal leading-tight tracking-wide">
                {product.title}
              </h1>

              <span className="block font-poppins text-xs tracking-widest uppercase font-semibold text-neutral-400">
                Luxury Handbound Album
              </span>
              
              <div className="font-poppins text-[20px] font-semibold text-charcoal pt-1">
                KWD {parseFloat(product.base_price).toFixed(3)}
              </div>

              {/* Star reviews line */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={13} className="fill-current text-[#BA9A73] stroke-[#BA9A73]" />
                  ))}
                  <span className="font-poppins text-[11px] text-neutral-400 font-light mt-0.5 ml-1">
                    (24 reviews)
                  </span>
                </div>

                {product.is_logo_engraving_supported && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#BA9A73]/10 border border-[#BA9A73]/20 text-[#BA9A73] font-poppins text-[9px] uppercase tracking-widest font-semibold">
                    <Sparkles size={9} className="fill-[#BA9A73]/20 text-[#BA9A73]" />
                    <span>Logo Engraving Supported</span>
                  </div>
                )}
              </div>
            </div>

            {/* Paragraph Description */}
            <p className="font-poppins text-[15px] text-neutral-500 leading-relaxed font-light">
              A timeless album designed to preserve your most meaningful memories with elegance and sophistication. Custom handcrafted spreads bound together.
            </p>

            {/* Features checklist with custom outline icons */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-xs text-neutral-600 font-poppins font-light">
                <BookOpen size={15} className="text-[#BA9A73] stroke-[1.5]" />
                <span>Premium leather cover</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-600 font-poppins font-light">
                <FileText size={15} className="text-[#BA9A73] stroke-[1.5]" />
                <span>Layflat pages</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-600 font-poppins font-light">
                <Layers size={15} className="text-[#BA9A73] stroke-[1.5]" />
                <span>Thick archival paper</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-600 font-poppins font-light">
                <Sparkles size={15} className="text-[#BA9A73] stroke-[1.5]" />
                <span>Custom embossing</span>
              </div>
              {(product.min_photo_count !== undefined || product.max_photo_count !== undefined) && (
                <div className="flex items-center gap-3 text-xs text-charcoal font-poppins font-medium border-t border-[#E5DEC9]/30 pt-3 mt-1">
                  <Sparkles size={14} className="text-[#BA9A73] stroke-[1.5]" />
                  <span>Photo Limits: {product.min_photo_count ?? 0} to {product.max_photo_count ?? 100} photos</span>
                </div>
              )}
            </div>

            {/* Album Size Selection Pills */}
            <div className="space-y-2.5 pt-4 border-t border-[#E5DEC9]/30">
              <h3 className="font-poppins text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                Album Size
              </h3>
              <div className="flex gap-2">
                {Array.from(new Set([
                  product.size,
                  product.specification?.album_size,
                ].filter(Boolean) as string[])).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(sz)}
                    className={`px-4 py-2.5 text-[11px] font-poppins rounded-lg border transition-all cursor-pointer ${
                      selectedSize === sz
                        ? 'border-2 border-[#BA9A73] bg-[#BA9A73]/5 text-charcoal font-semibold'
                        : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Album Pages Selection Pills */}
            <div className="space-y-2.5 pt-2">
              <h3 className="font-poppins text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                Pages
              </h3>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const minP = product.min_pages ?? 20;
                  const maxP = product.max_pages ?? 100;
                  const pageOptions = [];
                  pageOptions.push(minP +"-"+maxP)
                
                  return pageOptions.map((pgs) => (
                    <button
                      key={pgs}
                      className="px-4 py-2.5 text-[11px] font-poppins rounded-lg border-2 border-[#BA9A73] bg-[#BA9A73]/5 text-charcoal font-semibold"
                    >
                      {pgs} Pages
                    </button>
                  ));
                })()}
              </div>
            </div>

            {/* Album Color Selection Circles */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-poppins text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                    Cover Color
                  </h3>
                  {selectedColor && (
                    <span className="font-poppins text-xs text-charcoal/80 font-medium">
                      {selectedColor}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      className={`w-7 h-7 rounded-full border transition-all duration-300 relative focus:outline-none flex items-center justify-center cursor-pointer ${
                        selectedColor === color.name
                          ? 'ring-2 ring-[#BA9A73] ring-offset-2 scale-110'
                          : 'border-neutral-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    >
                      {selectedColor === color.name && (
                        <Check 
                          size={11} 
                          className={
                            color.hex.toLowerCase() === '#ffffff' || color.hex.toLowerCase() === '#f9f6f0' || color.hex.toLowerCase() === '#fff' || color.hex.toLowerCase() === '#f3f4f6'
                              ? 'text-charcoal stroke-[3]' 
                              : 'text-white stroke-[3]'
                          } 
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CTA Placement Deck */}
            <div className="pt-6 border-t border-[#E5DEC9]/30 space-y-3">
              {/* Option 1: Bespoke Single Purchase Flow */}
              <button
                onClick={handleBuyNow}
                className="w-full py-4 text-xs font-poppins font-bold uppercase tracking-widest rounded-lg cursor-pointer transition-all duration-300 bg-[#BA9A73] hover:bg-[#A8875E] text-white shadow-sm hover:shadow-md flex items-center justify-center gap-2"
              >
                <Sparkles size={14} className="fill-white/20 text-white" />
                <span>Buy Now (Upload & Purchase)</span>
              </button>

              {/* Option 2: Add to Cart (Without Uploading) */}
              <button
                onClick={handleAddToCart}
                disabled={isAdded}
                className={`w-full py-4 text-xs font-  font-bold uppercase tracking-widest rounded-lg cursor-pointer transition-all duration-300 flex items-center justify-center gap-2 border ${
                  isAdded 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'border-[#BA9A73] text-[#BA9A73] hover:bg-[#BA9A73]/5'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check size={14} className="stroke-[2.5]" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={14} />
                    <span>Add to Cart (Without Photos)</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>

        {/* Tab-driven metadata panels below columns */}
        <div className="space-y-6 pt-12 border-t border-[#E5DEC9]/20">
          
          {/* Tabs header row */}
          <div className="flex border-b border-[#E5DEC9]/30 gap-8 overflow-x-auto pb-2 scrollbar-none">
            {[
              { id: 'description', label: 'Description' },
              { id: 'materials', label: 'Materials' },
              { id: 'shipping', label: 'Shipping' },
              { id: 'care', label: 'Care Guide' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`font-sans text-[13px] font-medium uppercase tracking-wider pb-2 relative transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'text-charcoal border-b-2 border-charcoal font-bold' 
                    : 'text-neutral-400 hover:text-charcoal'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Active Tab Panel content */}
          <div className="min-h-[140px] max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                transition={{ duration: 0.3 }}
                className="space-y-4 font-sans text-sm text-neutral-500 leading-relaxed font-light"
              >
                {activeTab === 'description' && (
                  <>
                    <p>{product.full_description || product.short_description}</p>
                    <div className="space-y-2 pt-2 text-charcoal/80 font-medium">
                      <div className="flex items-center gap-2">
                        <Check size={14} className="text-[#BA9A73]" />
                        <span>Handcrafted by expert artisans</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check size={14} className="text-[#BA9A73]" />
                        <span>Premium materials built to last</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check size={14} className="text-[#BA9A73]" />
                        <span>Designed to be treasured forever</span>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'materials' && (
                  <div className="space-y-6">
                    <p>
                      Each physical keepsake features covers bound meticulously in premium Italian Silks, luxurious French Velvets, or raw Belgian Linen fabrics. Our pages rely exclusively on heavy acid-free archival sheets configured to hold dynamic contrast without fade or decay over generational timelines.
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-6 border-t border-[#E5DEC9]/20 font-sans text-xs">
                      {product.size && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Dimensions</span>
                          <span className="text-charcoal font-medium">{product.size}</span>
                        </div>
                      )}
                      {(product.min_pages !== undefined && product.max_pages !== undefined) && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Page Count Range</span>
                          <span className="text-charcoal font-medium">{product.min_pages} - {product.max_pages} pages</span>
                        </div>
                      )}
                      {(product.min_photo_count !== undefined && product.max_photo_count !== undefined) && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Photo Capacity</span>
                          <span className="text-charcoal font-medium">{product.min_photo_count} - {product.max_photo_count} photos</span>
                        </div>
                      )}
                      {product.specification?.material_type && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Cover Fabric</span>
                          <span className="text-charcoal font-medium">{product.specification.material_type}</span>
                        </div>
                      )}
                      {product.specification?.paper_quality && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Paper Quality</span>
                          <span className="text-charcoal font-medium">{product.specification.paper_quality}</span>
                        </div>
                      )}
                      {product.specification?.binding_type && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Binding Style</span>
                          <span className="text-charcoal font-medium">{product.specification.binding_type}</span>
                        </div>
                      )}
                      {product.specification?.finish_type && (
                        <div className="space-y-1">
                          <span className="block uppercase tracking-widest text-neutral-400 font-semibold text-[10px]">Luster Finish</span>
                          <span className="text-charcoal font-medium">{product.specification.finish_type}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <p>
                    Enjoy private nationwide courier delivery within Kuwait. Each wedding album is enveloped inside a beautiful silk-padded preservation chest. The absolute processing and craftsmanship buffer span across 7 to 10 standard business days to ensure meticulous detail checks.
                  </p>
                )}

                {activeTab === 'care' && (
                  <p>
                    To guarantee decades of uncompromised physical luster, we recommend storing your album flat in its specialized preservation chest. Avoid prolonged exposure to direct midday sunlight or humid drafts, and handle pages carefully by the outer borders.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="space-y-6 pt-12 border-t border-[#E5DEC9]/20">
            <div className="text-center space-y-2">
              <span className="font-sans text-[9px] uppercase tracking-[0.25em] font-semibold text-[#BA9A73]">
                Alternative Gems
              </span>
              <h2 className="font-serif text-2xl md:text-3xl font-light text-charcoal tracking-wide">
                Related Collections
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedProducts.map((p) => (
                <Link key={p.id} href={`/albums/${p.slug}/`} className="group block">
                  <div className="border border-[#E5DEC9]/30 bg-white p-4 overflow-hidden rounded-[20px] transition-all duration-700 hover:border-[#BA9A73]/30 hover:shadow-[0_12px_40px_rgba(186,154,115,0.06)] hover:-translate-y-1 transform">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-50 mb-5 rounded-xl">
                      <Image 
                        src={getOptimizedCloudinaryUrl(p.cover_image, 600)} 
                        alt={p.title}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-[1200ms] ease-[0.16, 1, 0.3, 1] group-hover:scale-[1.03]"
                        placeholder="blur"
                        blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjQ1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGMEU4Ii8+PC9zdmc+"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-baseline gap-2">
                        <h3 className="font-serif text-base font-medium text-charcoal group-hover:text-[#BA9A73] transition-colors duration-300">
                          {p.title}
                        </h3>
                        <span className="font-sans text-xs font-semibold text-[#BA9A73]">
                          KD {parseFloat(p.base_price).toFixed(3)}
                        </span>
                      </div>
                      <p className="font-sans text-[12px] text-neutral-500 line-clamp-2 leading-relaxed">
                        {p.short_description}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
