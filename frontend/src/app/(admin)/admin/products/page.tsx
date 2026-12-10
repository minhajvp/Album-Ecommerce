'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, Plus, Search, Edit2, Trash2, X, Eye, 
  CheckCircle, HelpCircle, Save, Loader2, Sparkles, AlertCircle, Upload
} from 'lucide-react';
import axios from 'axios';

import { Button } from '@/components/ui/Button';
import { DashboardSkeleton } from '@/components/skeletons/Skeletons';
import { productService } from '@/services/productService';
import { Product, Category } from '@/types/product';

// Empty form state blueprint
const INITIAL_FORM_STATE = {
  category_id: '',
  title: '',
  short_description: '',
  full_description: '',
  base_price: '0.000',
  cover_image: '',
  is_featured: false,
  is_active: true,
  min_pages: 20,
  max_pages: 100,
  min_photo_count: 0,
  max_photo_count: 100,
  size: '',
  colors: [] as { name: string; hex: string }[],
  is_logo_engraving_supported: false,
  specification: {
    material_type: '',
    paper_quality: '',
    binding_type: '',
    album_size: '',
    number_of_pages: 40,
    finish_type: '',
  },
  gallery_images: [] as { image: string; display_order: number }[],
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');

  // Form Mode States
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [formState, setFormState] = useState(INITIAL_FORM_STATE);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Gallery input helpers
  const [newGalleryUrl, setNewGalleryUrl] = useState<string>('');
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [uploadingGallery, setUploadingGallery] = useState<boolean>(false);
  const [coverProgress, setCoverProgress] = useState<number>(0);
  const [galleryUploads, setGalleryUploads] = useState<{ [filename: string]: number }>({});

  // Load all products and categories
  const fetchAllProducts = useCallback(async () => {
    try {
      setLoading(true);
      // For admin queries, the backend ViewSet returns all items including drafts
      const response = await productService.getProducts({ page: 1 });
      setProducts(response.results);
      
      const categoriesData = await productService.getCategories();
      setCategories(categoriesData);
      
      setError(null);
    } catch (err) {
      console.error('Error fetching admin products and categories:', err);
      setError('Unable to load our album inventory lists from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllProducts();
  }, [fetchAllProducts]);

  // Handle Toggles (is_active / is_featured) in real time
  const handleToggle = async (product: Product, field: 'is_active' | 'is_featured') => {
    try {
      const updatedValue = !product[field];
      const payload = {
        title: product.title,
        base_price: product.base_price,
        [field]: updatedValue,
      };
      
      // Update on backend
      await productService.updateProduct(product.id, payload);
      
      // Update in local state
      setProducts((prev) => 
        prev.map((p) => p.id === product.id ? { ...p, [field]: updatedValue } : p)
      );
    } catch (err) {
      console.error(`Error toggling ${field}:`, err);
      alert('Unable to sync changes to the server. Please try again.');
    }
  };

  // Trigger Edit mode
  const handleEditClick = (product: Product) => {
    setEditingSlug(product.id); // ID works as a fallback lookup
    setFormState({
      category_id: product.category?.id || '',
      title: product.title,
      short_description: product.short_description || '',
      full_description: product.full_description || '',
      base_price: parseFloat(product.base_price).toFixed(3),
      cover_image: product.cover_image || '',
      is_featured: product.is_featured,
      is_active: product.is_active,
      min_pages: product.min_pages ?? 20,
      max_pages: product.max_pages ?? 100,
      min_photo_count: product.min_photo_count ?? 0,
      max_photo_count: product.max_photo_count ?? 100,
      size: product.size || '',
      colors: product.colors || [],
      is_logo_engraving_supported: product.is_logo_engraving_supported || false,
      specification: {
        material_type: product.specification?.material_type || '',
        paper_quality: product.specification?.paper_quality || '',
        binding_type: product.specification?.binding_type || '',
        album_size: product.specification?.album_size || '',
        number_of_pages: product.specification?.number_of_pages || 40,
        finish_type: product.specification?.finish_type || '',
      },
      gallery_images: product.gallery_images?.map(g => ({
        image: g.image,
        display_order: g.display_order
      })) || [],
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  // Trigger Create mode
  const handleAddClick = () => {
    setEditingSlug(null);
    setFormState(INITIAL_FORM_STATE);
    setFormError(null);
    setIsFormOpen(true);
  };

  // Delete Action
  const handleDeleteClick = async (product: Product) => {
    if (!window.confirm(`Are you absolutely sure you want to delete "${product.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await productService.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('Unable to delete this product. Please try again.');
    }
  };

  // Add a gallery image URL
  const handleAddGalleryUrl = () => {
    if (!newGalleryUrl) return;
    setFormState((prev) => ({
      ...prev,
      gallery_images: [
        ...prev.gallery_images,
        { image: newGalleryUrl, display_order: prev.gallery_images.length }
      ],
    }));
    setNewGalleryUrl('');
  };

  // Remove a gallery image URL
  const handleRemoveGalleryUrl = (idx: number) => {
    setFormState((prev) => {
      const filtered = prev.gallery_images.filter((_, i) => i !== idx);
      // Re-map display orders sequentially
      const remapped = filtered.map((g, i) => ({ ...g, display_order: i }));
      return { ...prev, gallery_images: remapped };
    });
  };

  // Upload a local cover image directly to Cloudinary
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCover(true);
      setCoverProgress(0);
      setFormError(null);
      
      // 1. Get secure signature for catalog upload
      const signatureData = await productService.getCloudinarySignature();
      
      // 2. Prepare FormData for direct Cloudinary call
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', signatureData.api_key);
      formData.append('timestamp', signatureData.timestamp.toString());
      formData.append('signature', signatureData.signature);
      formData.append('folder', signatureData.folder);
      if (signatureData.upload_preset) {
        formData.append('upload_preset', signatureData.upload_preset);
      }

      const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${signatureData.cloud_name}/image/upload`;
      const response = await axios.post(cloudinaryUrl, formData, {
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total || file.size;
          const percent = Math.round((progressEvent.loaded * 100) / total);
          setCoverProgress(percent);
        }
      });
      
      setFormState((prev) => ({
        ...prev,
        cover_image: response.data.secure_url,
      }));
    } catch (err: any) {
      console.error('Cover image upload failed:', err);
      setFormError('Failed to upload cover image. Please verify file format.');
    } finally {
      setUploadingCover(false);
      setCoverProgress(0);
    }
  };

  // Upload local files to append to the product gallery showcase
  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setUploadingGallery(true);
      setFormError(null);

      // 1. Get secure signature
      const signatureData = await productService.getCloudinarySignature();
      const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${signatureData.cloud_name}/image/upload`;

      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Initialize progress for this file
        setGalleryUploads(prev => ({ ...prev, [file.name]: 0 }));

        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', signatureData.api_key);
        formData.append('timestamp', signatureData.timestamp.toString());
        formData.append('signature', signatureData.signature);
        formData.append('folder', signatureData.folder);
        if (signatureData.upload_preset) {
          formData.append('upload_preset', signatureData.upload_preset);
        }

        const response = await axios.post(cloudinaryUrl, formData, {
          onUploadProgress: (progressEvent) => {
            const total = progressEvent.total || file.size;
            const percent = Math.round((progressEvent.loaded * 100) / total);
            setGalleryUploads(prev => ({ ...prev, [file.name]: percent }));
          }
        });

        uploadedUrls.push(response.data.secure_url);

        // Remove from progress after success
        setGalleryUploads(prev => {
          const copy = { ...prev };
          delete copy[file.name];
          return copy;
        });
      }

      setFormState((prev) => ({
        ...prev,
        gallery_images: [
          ...prev.gallery_images,
          ...uploadedUrls.map((url, idx) => ({
            image: url,
            display_order: prev.gallery_images.length + idx,
          })),
        ],
      }));
    } catch (err: any) {
      console.error('Gallery image upload failed:', err);
      setFormError('Failed to upload one or more gallery images.');
    } finally {
      setUploadingGallery(false);
      setGalleryUploads({});
    }
  };

  // Form submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.title || !formState.base_price) {
      setFormError('Please fill out the album title and base price.');
      return;
    }

    if (!formState.category_id) {
      setFormError('Each product must be assigned to a category. Please select a category.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);

      const parsedPrice = parseFloat(formState.base_price);
      if (isNaN(parsedPrice)) {
        setFormError('Price must be a valid number.');
        setSubmitting(false);
        return;
      }

      const payload = {
        ...formState,
        base_price: parsedPrice.toFixed(3),
        min_pages: formState.min_pages ? parseInt(formState.min_pages.toString(), 10) : 20,
        max_pages: formState.max_pages ? parseInt(formState.max_pages.toString(), 10) : 100,
        min_photo_count: formState.min_photo_count ? parseInt(formState.min_photo_count.toString(), 10) : 0,
        max_photo_count: formState.max_photo_count ? parseInt(formState.max_photo_count.toString(), 10) : 100,
      };

      if (editingSlug) {
        // Edit Action
        await productService.updateProduct(editingSlug, payload);
      } else {
        // Create Action
        await productService.createProduct(payload);
      }

      setIsFormOpen(false);
      await fetchAllProducts();
    } catch (err: any) {
      console.error('Error submitting product form:', err);
      setFormError(err.response?.data?.error || 'An error occurred during submission.');
    } finally {
      setSubmitting(false);
    }
  };

  // Client side search filter
  const filteredProducts = products.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    (p.short_description && p.short_description.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 w-full relative">
      
      {/* 1. Dashboard Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <p className="text-xs text-neutral-400 font-poppins tracking-wide uppercase font-semibold">
            Catalog Administration
          </p>
          <h1 className="font-poppins text-2xl md:text-3xl font-medium text-charcoal">
            Albums Inventory
          </h1>
        </div>
        <Button 
          onClick={handleAddClick}
          className="bg-gold text-charcoal hover:bg-gold-light rounded-none flex items-center gap-2 font-semibold text-xs py-5 px-6 uppercase tracking-wider"
        >
          <Plus size={14} />
          <span>Add New Album</span>
        </Button>
      </div>

      {/* 2. Search & Controls */}
      <div className="relative max-w-md bg-white border border-luxury-border/30">
        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          placeholder="Filter albums in display..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs font-poppins rounded-none focus:outline-none focus:border-gold bg-transparent"
        />
      </div>

      {/* 3. Products List View Table */}
      {error ? (
        <div className="bg-red-50 border border-red-200/50 p-6 flex gap-3 text-red-700 max-w-lg">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-xs font-poppins font-semibold">Database Connection Error</p>
            <p className="text-[11px] font-poppins text-red-600/90 leading-relaxed">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchAllProducts} className="border-red-200 hover:bg-red-100">
              Retry Connection
            </Button>
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white border border-luxury-border/30 p-16 text-center space-y-4">
          <Package size={32} className="text-neutral-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-poppins text-base font-semibold text-charcoal">Inventory is Empty</h3>
            <p className="text-[11px] font-poppins text-neutral-400 max-w-xs mx-auto">
              {search ? 'No albums match your active search filter.' : 'Begin seeding or click "Add New Album" to define your luxury catalog.'}
            </p>
          </div>
          {search && (
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              Clear Filter
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-luxury-border/30 overflow-x-auto shadow-[0_4px_24px_rgba(28,28,28,0.01)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 text-[10px] uppercase tracking-widest text-neutral-400 font-semibold border-b border-luxury-border/30">
                <th className="p-4 pl-6">Album Visuals</th>
                <th className="p-4">Fabric / Materials</th>
                <th className="p-4 text-center">Starting Price</th>
                <th className="p-4 text-center">Featured</th>
                <th className="p-4 text-center">Active Status</th>
                <th className="p-4 text-right pr-6">Atelier Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-border/20 text-xs font-poppins text-neutral-700">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-neutral-50/50 transition-colors duration-250">
                  
                  {/* Title & Cover */}
                  <td className="p-4 pl-6 flex items-center gap-4">
                    <div className="relative h-12 w-16 bg-neutral-100 border border-luxury-border/20 overflow-hidden shrink-0">
                      <Image 
                        src={product.cover_image || 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=100'} 
                        alt={product.title} 
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="font-poppins text-sm font-medium text-charcoal">{product.title}</h4>
                      <p className="text-[10px] text-neutral-400 truncate max-w-xs">{product.slug}</p>
                    </div>
                  </td>

                  {/* Fabrics/Specs summary */}
                  <td className="p-4">
                    {product.specification ? (
                      <div className="space-y-0.5 text-[11px]">
                        <span className="font-medium text-neutral-800">{(product.specification.material_type || '').split(' (')[0]}</span>
                        <p className="text-[10px] text-neutral-400">{product.specification.album_size} • {product.specification.number_of_pages} Spreads</p>
                      </div>
                    ) : (
                      <span className="text-[10px] text-neutral-400 italic">No specs configured</span>
                    )}
                  </td>

                  {/* Base Price */}
                  <td className="p-4 text-center font-semibold text-gold">
                    KD {parseFloat(product.base_price).toFixed(3)}
                  </td>

                  {/* Featured toggle */}
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleToggle(product, 'is_featured')}
                      className={`inline-flex items-center justify-center h-6 px-2.5 text-[9px] uppercase tracking-wider font-semibold rounded-none cursor-pointer border ${
                        product.is_featured 
                          ? 'bg-gold/10 border-gold/30 text-gold-dark' 
                          : 'bg-neutral-100 border-neutral-200 text-neutral-400 hover:border-neutral-300'
                      }`}
                    >
                      {product.is_featured ? 'Featured' : 'Standard'}
                    </button>
                  </td>

                  {/* Active Toggle */}
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleToggle(product, 'is_active')}
                      className={`inline-flex items-center justify-center h-6 px-2.5 text-[9px] uppercase tracking-wider font-semibold rounded-none cursor-pointer border ${
                        product.is_active 
                          ? 'bg-green-50 border-green-200 text-green-700' 
                          : 'bg-red-50 border-red-200 text-red-600'
                      }`}
                    >
                      {product.is_active ? 'Active' : 'Draft'}
                    </button>
                  </td>

                  {/* Actions */}
                  <td className="p-4 text-right pr-6 space-x-2">
                    <button
                      onClick={() => handleEditClick(product)}
                      className="p-1.5 text-neutral-500 hover:text-charcoal border border-transparent hover:border-neutral-200 hover:bg-white transition-all cursor-pointer"
                      title="Edit Album"
                    >
                      <Edit2 size={13} />
                    </button>
                    <Link href={`/albums/${product.slug}/`} target="_blank">
                      <button
                        className="p-1.5 text-neutral-500 hover:text-charcoal border border-transparent hover:border-neutral-200 hover:bg-white transition-all cursor-pointer"
                        title="Preview Public View"
                      >
                        <Eye size={13} />
                      </button>
                    </Link>
                    <button
                      onClick={() => handleDeleteClick(product)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 border border-transparent hover:border-red-100 hover:bg-red-50 transition-all cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. Sliding CRUD Editor Side Panel Overlay */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 z-40 bg-charcoal/40"
            />
            {/* Editor Drawer */}
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-xl bg-warm-white border-l border-luxury-border/30 shadow-2xl flex flex-col h-screen"
            >
              
              {/* Drawer Header */}
              <div className="h-20 border-b border-luxury-border/20 px-6 sm:px-8 flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-gold fill-gold" />
                  <h3 className="font-poppins text-base font-semibold text-charcoal uppercase tracking-wider">
                    {editingSlug ? 'Refine Wedding Album' : 'Define Bespoke Album'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-neutral-400 hover:text-charcoal transition-colors border border-transparent hover:border-neutral-200 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form Content Scroll Pane */}
              <form onSubmit={handleFormSubmit} className="flex-grow overflow-y-auto p-6 sm:p-8 space-y-8">
                
                {formError && (
                  <div className="bg-red-50 border border-red-200/50 p-4 text-xs font-poppins text-red-700 flex gap-2 items-center">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Section A: Core ecommerce details */}
                <div className="space-y-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Core Commerce Data
                  </h4>

                  {/* Title */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Album Title</label>
                    <input 
                      type="text"
                      required
                      value={formState.title}
                      onChange={(e) => setFormState(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. The Royal Heritage - Italian Silk"
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                    />
                  </div>

                  {/* Category Selection dropdown */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Album Category *</label>
                    <select
                      required
                      value={formState.category_id}
                      onChange={(e) => setFormState(prev => ({ ...prev, category_id: e.target.value }))}
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold cursor-pointer"
                    >
                      <option value="">-- Select Product Category --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Pricing and status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Starting Price (KD)</label>
                      <input 
                        type="text"
                        required
                        value={formState.base_price}
                        onChange={(e) => setFormState(prev => ({ ...prev, base_price: e.target.value }))}
                        placeholder="e.g. 180.000"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div className="flex gap-4 items-end pb-3 text-[10px] font-poppins font-semibold uppercase tracking-wider text-charcoal flex-wrap gap-y-2">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input 
                          type="checkbox"
                          checked={formState.is_featured}
                          onChange={(e) => setFormState(prev => ({ ...prev, is_featured: e.target.checked }))}
                          className="rounded-none border-neutral-300 text-gold focus:ring-gold"
                        />
                        <span>Featured</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input 
                          type="checkbox"
                          checked={formState.is_active}
                          onChange={(e) => setFormState(prev => ({ ...prev, is_active: e.target.checked }))}
                          className="rounded-none border-neutral-300 text-gold focus:ring-gold"
                        />
                        <span>Active</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input 
                          type="checkbox"
                          checked={formState.is_logo_engraving_supported}
                          onChange={(e) => setFormState(prev => ({ ...prev, is_logo_engraving_supported: e.target.checked }))}
                          className="rounded-none border-neutral-300 text-gold focus:ring-gold"
                        />
                        <span>Logo Engraving</span>
                      </label>
                    </div>
                  </div>

                  {/* Cover image URL & Local Upload */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Cover Image</label>
                    <div className="flex gap-2">
                      <input 
                        type="url"
                        value={formState.cover_image}
                        onChange={(e) => setFormState(prev => ({ ...prev, cover_image: e.target.value }))}
                        placeholder="e.g. Paste direct cover image URL..."
                        className="flex-grow text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                      <label className="bg-charcoal text-white px-4 py-3 hover:bg-neutral-800 font-poppins text-xs font-semibold uppercase tracking-wider cursor-pointer flex items-center gap-1.5 transition-colors relative shrink-0">
                        {uploadingCover ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            <span>Uploading ({coverProgress}%)</span>
                          </>
                        ) : (
                          <>
                            <Upload size={12} />
                            <span>Upload Local</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverUpload}
                          disabled={uploadingCover}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                      </label>
                    </div>

                    {/* Cover image preview */}
                    {formState.cover_image && (
                      <div className="relative aspect-[3/2] w-full border border-luxury-border/20 bg-neutral-50 overflow-hidden mt-2 group">
                        <img 
                          src={formState.cover_image} 
                          alt="Cover preview" 
                          className="object-cover w-full h-full"
                        />
                        <button
                          type="button"
                          onClick={() => setFormState(prev => ({ ...prev, cover_image: '' }))}
                          className="absolute top-2 right-2 bg-white/95 text-red-600 p-2 hover:bg-red-50 transition-colors shadow-md rounded-none flex items-center gap-1 font-poppins text-[9px] uppercase tracking-wider font-semibold cursor-pointer"
                        >
                          <X size={12} />
                          <span>Remove Cover</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Short description */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Short Description</label>
                    <textarea 
                      rows={2}
                      value={formState.short_description}
                      onChange={(e) => setFormState(prev => ({ ...prev, short_description: e.target.value }))}
                      placeholder="Enter a brief, engaging summary of the album (1-2 sentences)..."
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold resize-none"
                    />
                  </div>

                  {/* Full description */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Full Editorial Narrative</label>
                    <textarea 
                      rows={4}
                      value={formState.full_description}
                      onChange={(e) => setFormState(prev => ({ ...prev, full_description: e.target.value }))}
                      placeholder="Enter detailed editorial highlights covering textures, weights, gilded pages..."
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold resize-none"
                    />
                  </div>
                 </div>

                {/* Sizing & Capacity Limits Section */}
                <div className="space-y-4 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Capacity & Sizing Configuration
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Size */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Album Sizing (e.g. 30x30 cm)</label>
                      <input 
                        type="text"
                        value={formState.size}
                        onChange={(e) => setFormState(prev => ({ ...prev, size: e.target.value }))}
                        placeholder="e.g. 30x30 cm"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Min Spreads / Pages */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Min Pages / Spreads</label>
                      <input 
                        type="number"
                        value={formState.min_pages}
                        onChange={(e) => setFormState(prev => ({ ...prev, min_pages: parseInt(e.target.value) || 0 }))}
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Max Pages */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Max Pages / Spreads</label>
                      <input 
                        type="number"
                        value={formState.max_pages}
                        onChange={(e) => setFormState(prev => ({ ...prev, max_pages: parseInt(e.target.value) || 0 }))}
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Min Photo Count */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Min Photo Count</label>
                      <input 
                        type="number"
                        value={formState.min_photo_count}
                        onChange={(e) => setFormState(prev => ({ ...prev, min_photo_count: parseInt(e.target.value) || 0 }))}
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Max Photo Count */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Max Photo Count</label>
                      <input 
                        type="number"
                        value={formState.max_photo_count}
                        onChange={(e) => setFormState(prev => ({ ...prev, max_photo_count: parseInt(e.target.value) || 0 }))}
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Album print/material specs */}
                <div className="space-y-4 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Print Specifications
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Material cover */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Material / Fabric</label>
                      <input 
                        type="text"
                        value={formState.specification.material_type}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, material_type: e.target.value }
                        }))}
                        placeholder="e.g. Raw Italian Silk (Champagne)"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Paper grade */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Paper Grade</label>
                      <input 
                        type="text"
                        value={formState.specification.paper_quality}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, paper_quality: e.target.value }
                        }))}
                        placeholder="e.g. Museum Archival Matte (230gsm)"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Binding Type */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Binding Type</label>
                      <input 
                        type="text"
                        value={formState.specification.binding_type}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, binding_type: e.target.value }
                        }))}
                        placeholder="e.g. Lay-Flat Hand-Bound"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Dimensions */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Album Size Dimensions</label>
                      <input 
                        type="text"
                        value={formState.specification.album_size}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, album_size: e.target.value }
                        }))}
                        placeholder="e.g. 12 x 12 inches"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Page volume count */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Page Volume Count</label>
                      <input 
                        type="number"
                        value={formState.specification.number_of_pages}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, number_of_pages: parseInt(e.target.value) || 40 }
                        }))}
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>

                    {/* Finish Coating */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Finish Coating</label>
                      <input 
                        type="text"
                        value={formState.specification.finish_type}
                        onChange={(e) => setFormState(prev => ({
                          ...prev,
                          specification: { ...prev.specification, finish_type: e.target.value }
                        }))}
                        placeholder="e.g. Matte Protective Finish"
                        className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>
                </div>

                {/* Section D: Solid Color Options */}
                <div className="space-y-4 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Fabric Colors Palette
                  </h4>
                  
                  {/* Add Color Tools */}
                  <div className="bg-neutral-50 p-4 border border-luxury-border/20 space-y-4">
                    <span className="text-[9px] uppercase tracking-wider font-semibold text-gold block">
                      Define Solid Color Option
                    </span>
                    <div className="flex flex-col sm:flex-row gap-3 items-end">
                      <div className="space-y-1 flex-grow">
                        <label className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold">Color Label Name</label>
                        <input
                          type="text"
                          id="new-color-name"
                          placeholder="e.g. French Rose Dust"
                          className="w-full text-xs font-poppins p-2.5 bg-white border border-luxury-border/30 rounded-none focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 shrink-0">
                        <label className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold block">Select Hex</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            id="new-color-hex"
                            defaultValue="#D4AF37"
                            className="w-10 h-10 border border-luxury-border/30 cursor-pointer bg-white"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nameInput = document.getElementById('new-color-name') as HTMLInputElement;
                          const hexInput = document.getElementById('new-color-hex') as HTMLInputElement;
                          if (nameInput && nameInput.value.trim() && hexInput) {
                            const newColorName = nameInput.value.trim();
                            const newColorHex = hexInput.value;
                            
                            // Check if color already exists
                            if (formState.colors.some(c => c.name.toLowerCase() === newColorName.toLowerCase())) {
                              alert('A color with this name already exists.');
                              return;
                            }
                            
                            setFormState(prev => ({
                              ...prev,
                              colors: [...prev.colors, { name: newColorName, hex: newColorHex }]
                            }));
                            nameInput.value = '';
                          }
                        }}
                        className="bg-charcoal text-white px-4 py-2.5 hover:bg-neutral-800 font-poppins text-xs font-semibold uppercase tracking-wider cursor-pointer h-10 shrink-0"
                      >
                        Add Color
                      </button>
                    </div>
                  </div>

                  {/* Added Colors Previews Grid */}
                  {formState.colors.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-50 p-4 border border-luxury-border/20">
                      {formState.colors.map((color, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white border border-luxury-border/20 p-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <span 
                              className="w-6 h-6 rounded-full border border-neutral-200 block shadow-inner shrink-0" 
                              style={{ backgroundColor: color.hex }}
                            />
                            <div className="space-y-0.5 min-w-0">
                              <span className="text-xs font-medium text-charcoal block truncate">{color.name}</span>
                              <span className="text-[9px] text-neutral-400 font-mono block leading-none">{color.hex.toUpperCase()}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFormState(prev => ({
                                ...prev,
                                colors: prev.colors.filter((_, i) => i !== idx)
                              }));
                            }}
                            className="p-1 text-neutral-400 hover:text-red-600 transition-colors"
                            title="Remove Color Option"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center border border-dashed border-neutral-200 text-neutral-400 text-[10px] font-poppins leading-normal">
                      No custom color options defined yet. Add solid colors for customers to choose from on the details page.
                    </div>
                  )}
                </div>

                {/* Section C: Gallery carousel uploads list */}
                <div className="space-y-4 pt-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Gallery Showcases
                  </h4>

                  {/* Add URL & Local Upload */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Gallery Showcase Images</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex flex-grow gap-2">
                        <input 
                          type="url"
                          value={newGalleryUrl}
                          onChange={(e) => setNewGalleryUrl(e.target.value)}
                          placeholder="Paste image link here..."
                          className="flex-grow text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          onClick={handleAddGalleryUrl}
                          className="bg-charcoal text-white px-4 py-3 hover:bg-neutral-800 font-poppins text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0"
                        >
                          Add URL
                        </button>
                      </div>
                      
                      <label className="bg-gold text-charcoal px-4 py-3 hover:bg-gold-light font-poppins text-xs font-semibold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 transition-colors relative shrink-0">
                        {uploadingGallery ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={12} />
                            <span>Upload Local</span>
                          </>
                        )}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleGalleryUpload}
                          disabled={uploadingGallery}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Gallery uploads in progress */}
                  {Object.keys(galleryUploads).length > 0 && (
                    <div className="bg-neutral-50 p-4 border border-luxury-border/20 space-y-2">
                      <span className="text-[9px] uppercase tracking-wider font-semibold text-gold block">
                        Uploading Gallery Images ({Object.keys(galleryUploads).length} active)
                      </span>
                      <div className="space-y-2">
                        {Object.entries(galleryUploads).map(([filename, percent]) => (
                          <div key={filename} className="text-[10px] font-poppins text-neutral-600 flex flex-col gap-1">
                            <div className="flex justify-between">
                              <span className="truncate max-w-[200px] font-medium">{filename}</span>
                              <span className="font-semibold text-gold">{percent}%</span>
                            </div>
                            <div className="w-full bg-neutral-200 h-1">
                              <div className="bg-gold h-full transition-all duration-300" style={{ width: `${percent}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Renders list of current gallery images */}
                  {formState.gallery_images.length > 0 && (
                    <div className="grid grid-cols-2 gap-4 bg-neutral-50 p-4 border border-luxury-border/20">
                      {formState.gallery_images.map((g, idx) => (
                        <div key={idx} className="relative aspect-[4/3] w-full border border-luxury-border/20 bg-white group">
                          <Image 
                            src={g.image} 
                            alt={`Gallery draft ${idx}`} 
                            fill
                            sizes="(max-width: 768px) 50vw, 25vw"
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-charcoal/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300">
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryUrl(idx)}
                              className="bg-white/90 text-red-600 p-2 hover:bg-red-50 transition-colors shadow-md rounded-none flex items-center gap-1 font-poppins text-[9px] uppercase tracking-wider font-semibold cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>Remove</span>
                            </button>
                          </div>
                          <span className="absolute bottom-2 left-2 bg-charcoal/60 text-white font-poppins text-[8px] px-1.5 py-0.5 rounded-none">
                            Order {g.display_order}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </form>

              {/* Drawer Footer Actions */}
              <div className="h-20 border-t border-luxury-border/20 px-6 sm:px-8 flex items-center justify-end gap-3 bg-white shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                  disabled={submitting}
                  className="rounded-none text-xs"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleFormSubmit}
                  disabled={submitting}
                  className="rounded-none bg-gold text-charcoal hover:bg-gold-light px-8 flex items-center gap-2 text-xs py-5 font-semibold uppercase tracking-wider"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Writing Atelier...</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>Save Album</span>
                    </>
                  )}
                </Button>
              </div>

            </motion.aside>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
