'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers, Plus, Search, Edit2, Trash2, X,
  Save, Loader2, Sparkles, AlertCircle, FolderOpen, ChevronDown,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { DashboardSkeleton } from '@/components/skeletons/Skeletons';
import { productService } from '@/services/productService';
import { MainCategory } from '@/types/product';

export default function AdminMainCategoriesPage() {
  const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');

  // Expansion state - which main cat rows are expanded to show subcats
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Form state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const data = await productService.getMainCategories();
      setMainCategories(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      console.error('Error fetching main categories:', err);
      setError('Unable to load main categories from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddClick = () => {
    setEditingSlug(null);
    setCategoryName('');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (cat: MainCategory) => {
    setEditingSlug(cat.slug);
    setCategoryName(cat.name);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleDeleteClick = async (cat: MainCategory) => {
    if (
      !window.confirm(
        `Delete main category "${cat.name}"? Subcategories will lose their parent assignment but will NOT be deleted.`
      )
    )
      return;
    try {
      await productService.deleteMainCategory(cat.slug);
      setMainCategories((prev) => prev.filter((c) => c.slug !== cat.slug));
    } catch (err) {
      console.error('Error deleting main category:', err);
      alert('Unable to delete this main category. Please try again.');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      setFormError('Please enter a main category name.');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      const payload = { name: categoryName.trim() };
      if (editingSlug) {
        await productService.updateMainCategory(editingSlug, payload);
      } else {
        await productService.createMainCategory(payload);
      }
      setIsFormOpen(false);
      await fetchAll();
    } catch (err: any) {
      console.error('Error submitting main category form:', err);
      setFormError(
        err.response?.data?.name?.[0] ||
          err.response?.data?.detail ||
          'An error occurred during submission.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = mainCategories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6 w-full relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <p className="text-xs text-neutral-400 font-poppins tracking-wide uppercase font-semibold">
            Navigation Structure
          </p>
          <h1 className="font-poppins text-2xl md:text-3xl font-medium text-charcoal">
            Main Categories
          </h1>
        </div>
        <Button
          onClick={handleAddClick}
          className="bg-gold text-charcoal hover:bg-gold-light rounded-none flex items-center gap-2 font-semibold text-xs py-5 px-6 uppercase tracking-wider"
        >
          <Plus size={14} />
          <span>Add Main Category</span>
        </Button>
      </div>

      {/* Info Banner */}
      <div className="bg-gold/5 border border-gold/20 p-4 text-xs font-poppins text-neutral-600 leading-relaxed">
        <strong className="text-charcoal">Main categories</strong> appear in the public navbar (e.g.{' '}
        <em>Books, Prints, Gifts, Magazine</em>). Sub-categories are managed separately under{' '}
        <strong>Categories</strong> and are assigned to a main category there.
      </div>

      {/* Search */}
      <div className="relative max-w-md bg-white border border-luxury-border/30">
        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          placeholder="Filter main categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs font-poppins rounded-none focus:outline-none focus:border-gold bg-transparent"
        />
      </div>

      {/* Table / Empty States */}
      {error ? (
        <div className="bg-red-50 border border-red-200/50 p-6 flex gap-3 text-red-700 max-w-lg">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-xs font-poppins font-semibold">Connection Error</p>
            <p className="text-[11px] font-poppins text-red-600/90 leading-relaxed">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAll}
              className="border-red-200 hover:bg-red-100"
            >
              Retry
            </Button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-luxury-border/30 p-16 text-center space-y-4">
          <Layers size={32} className="text-neutral-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-poppins text-base font-semibold text-charcoal">
              No Main Categories Found
            </h3>
            <p className="text-[11px] font-poppins text-neutral-400 max-w-xs mx-auto">
              {search
                ? 'No main categories match your search.'
                : 'Create your first main category to appear in the navbar.'}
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
                <th className="p-4 pl-6">Main Category</th>
                <th className="p-4">Slug</th>
                <th className="p-4">Subcategories</th>
                <th className="p-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-border/20 text-xs font-poppins text-neutral-700">
              {filtered.map((cat) => (
                <React.Fragment key={cat.id}>
                  <tr className="hover:bg-neutral-50/50 transition-colors duration-200">
                    {/* Name */}
                    <td className="p-4 pl-6 font-medium text-charcoal">
                      <div className="flex items-center gap-2">
                        <Layers size={14} className="text-gold shrink-0" />
                        <span>{cat.name}</span>
                      </div>
                    </td>

                    {/* Slug */}
                    <td className="p-4 text-neutral-400 font-mono text-[11px]">{cat.slug}</td>

                    {/* Subcategories count + expand */}
                    <td className="p-4">
                      {cat.subcategories && cat.subcategories.length > 0 ? (
                        <button
                          onClick={() => toggleExpand(cat.id)}
                          className="flex items-center gap-1.5 text-[11px] font-medium text-gold hover:text-gold-dark transition-colors cursor-pointer"
                        >
                          <span>{cat.subcategories.length} sub-categories</span>
                          <ChevronDown
                            size={12}
                            className={`transition-transform duration-200 ${
                              expandedIds.has(cat.id) ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      ) : (
                        <span className="text-neutral-300 text-[11px]">None</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right pr-6 space-x-2">
                      <button
                        onClick={() => handleEditClick(cat)}
                        className="p-1.5 text-neutral-500 hover:text-charcoal border border-transparent hover:border-neutral-200 hover:bg-white transition-all cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(cat)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 border border-transparent hover:border-red-100 hover:bg-red-50 transition-all cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>

                  {/* Expandable subcategory rows */}
                  <AnimatePresence>
                    {expandedIds.has(cat.id) &&
                      cat.subcategories &&
                      cat.subcategories.length > 0 && (
                        <tr key={`${cat.id}-sub`}>
                          <td colSpan={4} className="p-0">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-neutral-50/70 border-t border-luxury-border/20 pl-12 pr-6 py-3 space-y-2">
                                {cat.subcategories.map((sub) => (
                                  <div
                                    key={sub.id}
                                    className="flex items-center gap-2 text-[11px] text-neutral-500"
                                  >
                                    <FolderOpen size={11} className="text-gold/60 shrink-0" />
                                    <span className="font-medium text-charcoal/70">{sub.name}</span>
                                    <span className="font-mono text-neutral-300 text-[10px]">
                                      /{sub.slug}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Drawer Editor */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 z-40 bg-charcoal/40"
            />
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
                    {editingSlug ? 'Edit Main Category' : 'New Main Category'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 text-neutral-400 hover:text-charcoal transition-colors border border-transparent hover:border-neutral-200 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleFormSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
                {formError && (
                  <div className="bg-red-50 border border-red-200/50 p-4 text-xs font-poppins text-red-700 flex gap-2 items-center">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                <div className="space-y-4">
                  <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold border-b border-luxury-border/20 pb-2">
                    Main Category Details
                  </h4>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                      Category Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g. Books, Prints, Gifts, Magazine"
                      className="w-full text-xs font-poppins p-3 bg-white border border-luxury-border/30 rounded-none focus:outline-none focus:border-gold"
                    />
                    <p className="text-[10px] text-neutral-400 mt-1">
                      This name will appear in the public navigation bar.
                    </p>
                  </div>
                </div>
              </form>

              {/* Drawer Footer */}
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
