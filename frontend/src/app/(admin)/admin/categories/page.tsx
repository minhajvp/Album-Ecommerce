'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FolderOpen, Plus, Search, Edit2, Trash2, X, 
  Save, Loader2, Sparkles, AlertCircle, FileText
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { DashboardSkeleton } from '@/components/skeletons/Skeletons';
import { productService } from '@/services/productService';
import { Category, MainCategory } from '@/types/product';
import { getCategoryImageUrl } from '@/lib/image';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');

  // Form Mode States
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState<string>('');
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Load all categories
  const fetchAllCategories = useCallback(async () => {
    try {
      setLoading(true);
      const [data, mainData] = await Promise.all([
        productService.getCategories(),
        productService.getMainCategories(),
      ]);
      setCategories(Array.isArray(data) ? data : []);
      setMainCategories(Array.isArray(mainData) ? mainData : []);
      setError(null);
    } catch (err) {
      console.error('Error fetching admin categories:', err);
      setError('Unable to load our album categories from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllCategories();
  }, [fetchAllCategories]);

  // Trigger Edit mode
  const handleEditClick = (category: Category) => {
    setEditingSlug(category.slug);
    setCategoryName(category.name);
    setSelectedMainCategoryId(category.main_category?.id || '');
    setImageFile(null);
    setImagePreview(category.image ? getCategoryImageUrl(category.image) : null);
    setFormError(null);
    setIsFormOpen(true);
  };

  // Trigger Create mode
  const handleAddClick = () => {
    setEditingSlug(null);
    setCategoryName('');
    setSelectedMainCategoryId('');
    setImageFile(null);
    setImagePreview(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  // Delete Action
  const handleDeleteClick = async (category: Category) => {
    if (!window.confirm(`Are you absolutely sure you want to delete category "${category.name}"? Existing products belonging to this category will have their category field set to none.`)) {
      return;
    }
    try {
      await productService.deleteCategory(category.slug);
      setCategories((prev) => prev.filter((c) => c.slug !== category.slug));
    } catch (err) {
      console.error('Error deleting category:', err);
      alert('Unable to delete this category. Please try again.');
    }
  };

  // Form submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      setFormError('Please specify a category name.');
      return;
    }
    if (!selectedMainCategoryId) {
      setFormError('Please select a main category.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);

      const formData = new FormData();
      formData.append('name', categoryName.trim());
      formData.append('main_category_id', selectedMainCategoryId);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (editingSlug) {
        await productService.updateCategory(editingSlug, formData);
      } else {
        await productService.createCategory(formData);
      }

      setIsFormOpen(false);
      await fetchAllCategories();
    } catch (err: any) {
      console.error('Error submitting category form:', err);
      setFormError(err.response?.data?.name?.[0] || err.response?.data?.image?.[0] || err.response?.data?.detail || 'An error occurred during submission.');
    } finally {
      setSubmitting(false);
    }
  };

  // Client side search filter
  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 w-full relative">
      
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <p className="text-xs text-neutral-400 font-poppins tracking-wide uppercase font-semibold">
            Catalog Structure
          </p>
          <h1 className="font-poppins text-2xl md:text-3xl font-medium text-charcoal">
            Product Categories
          </h1>
        </div>
        <Button 
          onClick={handleAddClick}
          className="bg-gold text-charcoal hover:bg-gold-light rounded-none flex items-center gap-2 font-semibold text-xs py-5 px-6 uppercase tracking-wider"
        >
          <Plus size={14} />
          <span>Add New Category</span>
        </Button>
      </div>

      {/* Search Controls */}
      <div className="relative max-w-md bg-white border border-luxury-border/30">
        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          placeholder="Filter categories in list..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs font-poppins rounded-none focus:outline-none focus:border-gold bg-transparent"
        />
      </div>

      {/* Categories List View Table */}
      {error ? (
        <div className="bg-red-50 border border-red-200/50 p-6 flex gap-3 text-red-700 max-w-lg">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-xs font-poppins font-semibold">Database Connection Error</p>
            <p className="text-[11px] font-poppins text-red-600/90 leading-relaxed">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchAllCategories} className="border-red-200 hover:bg-red-100">
              Retry Connection
            </Button>
          </div>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="bg-white border border-luxury-border/30 p-16 text-center space-y-4">
          <FolderOpen size={32} className="text-neutral-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-poppins text-base font-semibold text-charcoal">Categories List is Empty</h3>
            <p className="text-[11px] font-poppins text-neutral-400 max-w-xs mx-auto">
              {search ? 'No categories match your active search filter.' : 'Begin by creating a new category to organize your premium catalog.'}
            </p>
          </div>
          {search && (
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              Clear Filter
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-luxury-border/30 overflow-x-auto shadow-[0_4px_24px_rgba(28,28,28,0.01)] max-w-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 text-[10px] uppercase tracking-widest text-neutral-400 font-semibold border-b border-luxury-border/30">
                <th className="p-4 pl-6">Category Name</th>
                <th className="p-4">Main Category</th>
                <th className="p-4">Route Slug</th>
                <th className="p-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-border/20 text-xs font-poppins text-neutral-700">
              {filteredCategories.map((category) => (
                <tr key={category.id} className="hover:bg-neutral-50/50 transition-colors duration-250">
                  
                  {/* Category Name */}
                  <td className="p-4 pl-6 font-medium text-charcoal flex items-center gap-3">
                    <FolderOpen size={14} className="text-gold shrink-0" />
                    <span>{category.name}</span>
                  </td>

                  {/* Main Category Badge */}
                  <td className="p-4">
                    {category.main_category ? (
                      <span className="inline-flex items-center gap-1 bg-gold/10 text-gold text-[10px] font-semibold px-2 py-0.5 uppercase tracking-wider">
                        {category.main_category.name}
                      </span>
                    ) : (
                      <span className="text-neutral-300 text-[10px]">Unassigned</span>
                    )}
                  </td>

                  {/* Slug */}
                  <td className="p-4 text-neutral-400 font-mono text-[11px]">
                    {category.slug}
                  </td>

                  {/* Actions */}
                  <td className="p-4 text-right pr-6 space-x-2">
                    <button
                      onClick={() => handleEditClick(category)}
                      className="p-1.5 text-neutral-500 hover:text-charcoal border border-transparent hover:border-neutral-200 hover:bg-white transition-all cursor-pointer"
                      title="Edit Category Name"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(category)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 border border-transparent hover:border-red-100 hover:bg-red-50 transition-all cursor-pointer"
                      title="Delete Category"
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

      {/* Sliding CRUD Editor Side Panel Overlay */}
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
              className="fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-md bg-warm-white border-l border-luxury-border/30 shadow-2xl flex flex-col h-screen"
            >
              
              {/* Drawer Header */}
              <div className="h-20 border-b border-luxury-border/20 px-6 flex items-center justify-between bg-white shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-gold fill-gold" />
                  <h3 className="font-poppins text-base font-semibold text-charcoal uppercase tracking-wider">
                    {editingSlug ? 'Refine Category' : 'Define Category'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-neutral-400 hover:text-charcoal transition-colors border border-transparent hover:border-neutral-200 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleFormSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
                
                {formError && (
                  <div className="bg-red-50 border border-red-200/50 p-4 text-xs font-poppins text-red-700 flex gap-2 items-center">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                  <div className="space-y-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Category Information
                  </h4>

                  {/* Main Category */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                      Main Category <span className="text-red-400">*</span>
                    </label>
                    <select
                      required
                      value={selectedMainCategoryId}
                      onChange={(e) => setSelectedMainCategoryId(e.target.value)}
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold appearance-none"
                    >
                      <option value="">— Select a main category —</option>
                      {mainCategories.map((mc) => (
                        <option key={mc.id} value={mc.id}>
                          {mc.name}
                        </option>
                      ))}
                    </select>
                    {mainCategories.length === 0 && (
                      <p className="text-[10px] text-amber-600 mt-1">
                        No main categories exist yet. Create one under <strong>Main Categories</strong> first.
                      </p>
                    )}
                  </div>

                  {/* Name */}
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Category Name <span className="text-red-400">*</span></label>
                    <input 
                      type="text"
                      required
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g. Velvet Collections"
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                    />
                  </div>

                  {/* Category Cover Image (Optional) */}
                  <div className="space-y-2 pt-2">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold block">
                      Category Image Cover (Optional)
                    </label>
                    
                    {imagePreview && (
                      <div className="relative w-full h-36 bg-neutral-50 border border-neutral-200 overflow-hidden rounded-xl">
                        <img 
                          src={imagePreview} 
                          alt="Category Cover Preview" 
                          className="w-full h-full object-cover grayscale opacity-90"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setImageFile(null);
                            setImagePreview(null);
                          }}
                          className="absolute top-2 right-2 bg-black/75 hover:bg-black text-white p-1.5 rounded-full z-10 transition-colors cursor-pointer"
                          title="Remove Image"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-center w-full">
                      <label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-luxury-border/40 hover:border-gold/60 transition-colors cursor-pointer bg-white">
                        <div className="flex flex-col items-center justify-center pt-3 pb-3">
                          <p className="text-[10px] text-neutral-400 font-poppins uppercase tracking-wider text-center px-4">
                            {imageFile ? imageFile.name : 'Click to select category cover image'}
                          </p>
                        </div>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setImageFile(file);
                              setImagePreview(URL.createObjectURL(file));
                            }
                          }}
                          className="hidden" 
                        />
                      </label>
                    </div>
                  </div>
                </div>

              </form>

              {/* Drawer Footer Actions */}
              <div className="h-20 border-t border-luxury-border/20 px-6 flex items-center justify-end gap-3 bg-white shrink-0">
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
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>Save Category</span>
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
