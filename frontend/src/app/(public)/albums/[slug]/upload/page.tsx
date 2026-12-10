'use client';

import React, { useEffect, useState, use, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  ArrowLeft, Upload, X, CheckCircle2, AlertTriangle,
  GripVertical, Lock, FileImage, Check, Sparkles, AlertCircle, RefreshCw
} from 'lucide-react';
import axios from 'axios';

import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/skeletons/Skeletons';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { uploadService } from '@/services/uploadService';
import { productService } from '@/services/productService';
import { UploadSession, UploadedImage } from '@/types/upload';
import { Product } from '@/types/product';
import apiClient from '@/lib/apiClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface UploadingFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  error?: string;
}

export default function UploadPage({ params }: PageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const flowParam = searchParams.get('flow') || '';
  const sizeParam = searchParams.get('size') || '';
  const pagesParam = searchParams.get('pages') || '';
  const colorParam = searchParams.get('color') || '';

  const { addItem, setBuyNowItem } = useCartStore();
  const { isAuthenticated, user, isLoading: authLoading } = useAuthStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [session, setSession] = useState<UploadSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Upload progress mapping
  const [uploadingFiles, setUploadingFiles] = useState<{ [id: string]: UploadingFile }>({});
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);

  // Custom guidelines toggle state
  const [showGuidelines, setShowGuidelines] = useState<boolean>(true);
  const [confirmingSession, setConfirmingSession] = useState<boolean>(false);

  // Reorderable list state
  const [imagesList, setImagesList] = useState<UploadedImage[]>([]);

  // Logo engraving states
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState<boolean>(false);
  const [logoProgress, setLogoProgress] = useState<number>(0);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Persistent reference cache of File binary objects to support robust failed retries
  const fileObjectsRef = useRef<{ [id: string]: File }>({});

  const handleAddToCartAndCheckout = () => {
    if (!product || !session) return;

    const chosenSize = sizeParam ? decodeURIComponent(sizeParam) : (product.size || product.specification?.album_size || '30x30 cm');
    const chosenPages = pagesParam ? `${pagesParam} Pages` : (product.min_pages ? `${product.min_pages} Pages` : '20 Pages');
    const chosenColor = colorParam ? decodeURIComponent(colorParam) : '';

    if (flowParam === 'buy-now') {
      setBuyNowItem({
        productId: product.id,
        productTitle: product.title,
        productSlug: product.slug,
        coverImage: product.cover_image || '',
        basePrice: Number(product.base_price),
        uploadSessionId: session.id,
        imageCount: imagesList.length,
        quantity: 1,
        size: chosenSize,
        pages: chosenPages,
        color: chosenColor || undefined
      });
      router.push('/checkout?flow=buy-now');
    } else {
      addItem({
        productId: product.id,
        productTitle: product.title,
        productSlug: product.slug,
        coverImage: product.cover_image || '',
        basePrice: Number(product.base_price),
        uploadSessionId: session.id,
        imageCount: imagesList.length,
        quantity: 1,
        size: chosenSize,
        pages: chosenPages,
        color: chosenColor || undefined
      });
      router.push('/cart');
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    async function initializeSession() {
      try {
        setLoading(true);
        // 1. Fetch product
        const prod = await productService.getProductBySlug(slug);
        setProduct(prod);
        document.title = `Upload Center: ${prod.title} | Q Albums`;

        // 2. Fetch existing sessions to check if there is an active draft session
        const sessionsResponse = await apiClient.get('/uploads/sessions/');
        const userSessions: UploadSession[] = sessionsResponse.data.data;

        // Look for an existing draft session for this product
        let activeSession = userSessions.find(
          s => s.product === prod.id && s.status !== 'confirmed'
        );

        // If no draft session exists, initialize a new session
        if (!activeSession) {
          activeSession = await uploadService.createUploadSession(prod.id);
        } else {
          // If we found a draft session, load its details (to ensure we fetch all relations/images)
          activeSession = await uploadService.getUploadSession(activeSession.id);
        }

        setSession(activeSession);
        // Sort images by display_order
        const sortedImages = [...activeSession.images].sort((a, b) => a.display_order - b.display_order);
        setImagesList(sortedImages);
        if (activeSession.logo_preview_url) {
          setLogoPreviewUrl(activeSession.logo_preview_url);
        }
        setError(null);
      } catch (err: any) {
        console.error('Failed to initialize upload studio:', err);
        setError('Upload workspace could not be prepared. Please ensure your connection is secure.');
      } finally {
        setLoading(false);
      }
    }

    initializeSession();
  }, [slug, isAuthenticated]);

  // Prevent drag-overs from opening images in browser
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const onDragLeave = () => {
    setIsDraggingOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);

    if (session?.is_confirmed) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesUpload(Array.from(e.dataTransfer.files));
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (session?.is_confirmed) return;

    if (e.target.files && e.target.files.length > 0) {
      handleFilesUpload(Array.from(e.target.files));
    }
  };

  const handleFilesUpload = async (files: File[]) => {
    if (!session) return;

    // Enforce pre-upload limit validations
    const maxLimit = 100;
    const currentCount = imagesList.length;
    const pendingUploads = Object.values(uploadingFiles).filter(f => f.status === 'uploading' || f.status === 'pending').length;

    if (currentCount + pendingUploads + files.length > maxLimit) {
      alert(`Limit exceeded. You can only upload a maximum of ${maxLimit} images per session. Currently registered/queued: ${currentCount + pendingUploads}.`);
      return;
    }

    // Filter files for 25MB max and supported format types
    const validFiles: File[] = [];
    const rejectedFiles: string[] = [];

    files.forEach(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/tiff', 'image/webp'].includes(file.type) ||
        file.name.toLowerCase().endsWith('.jpg') ||
        file.name.toLowerCase().endsWith('.jpeg') ||
        file.name.toLowerCase().endsWith('.png') ||
        file.name.toLowerCase().endsWith('.webp') ||
        file.name.toLowerCase().endsWith('.tiff') ||
        file.name.toLowerCase().endsWith('.tif');

      const isValidSize = file.size <= 25 * 1024 * 1024; // Strict 25MB

      if (isValidType && isValidSize) {
        validFiles.push(file);
      } else {
        rejectedFiles.push(`${file.name} (${isValidSize ? 'Unsupported format' : 'Exceeds 25MB limit'})`);
      }
    });

    if (rejectedFiles.length > 0) {
      alert(`The following files were rejected:\n${rejectedFiles.join('\n')}\n\nAllowed: JPEG, PNG, TIFF, WEBP (Max 25MB).`);
    }

    if (validFiles.length === 0) return;

    // Initialize progress indicators and cache binary File references
    const newUploads: { [id: string]: UploadingFile } = {};
    validFiles.forEach(file => {
      const uploadId = Math.random().toString(36).substring(7);

      // Cache binary reference for failed retries
      fileObjectsRef.current[uploadId] = file;

      newUploads[uploadId] = {
        id: uploadId,
        name: file.name,
        size: file.size,
        progress: 0,
        status: 'pending'
      };

      // Kick off individual upload
      uploadSingleFile(uploadId, file);
    });

    setUploadingFiles(prev => ({ ...prev, ...newUploads }));
  };

  const uploadSingleFile = async (uploadId: string, file: File) => {
    if (!session) return;

    try {
      // Set to uploading status
      setUploadingFiles(prev => {
        if (!prev[uploadId]) return prev;
        return {
          ...prev,
          [uploadId]: { ...prev[uploadId], status: 'uploading', progress: 5, error: undefined }
        };
      });

      // 1. Fetch Cloudinary secure cryptographic signature from server
      const signatureData = await uploadService.getCloudinarySignature(session.id);

      // 2. Perform direct browser-to-Cloudinary upload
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
          // Scale from 5% to 90% (leaving 10% for registering on backend)
          const scaledPercent = Math.min(90, 5 + Math.round(percent * 0.85));

          setUploadingFiles(prev => {
            if (!prev[uploadId]) return prev;
            return {
              ...prev,
              [uploadId]: { ...prev[uploadId], progress: scaledPercent }
            };
          });
        }
      });

      const { secure_url, public_id } = response.data;

      // 3. SECURE PRESERVATION: original_image_url is the untouched secure_url with NO quality compression.
      // preview_image_url is customized with dynamic Cloudinary transformations for fast rendering
      const previewUrl = secure_url.replace('/image/upload/', '/image/upload/c_scale,w_1200,q_auto,f_auto/');

      setUploadingFiles(prev => {
        if (!prev[uploadId]) return prev;
        return {
          ...prev,
          [uploadId]: { ...prev[uploadId], progress: 95 }
        };
      });

      // 4. Register newly uploaded image on our Django database (backend does Admin API spoof checking)
      const registeredImage = await uploadService.registerUploadedImage(session.id, {
        original_image_url: secure_url,
        preview_image_url: previewUrl,
        cloudinary_public_id: public_id
      });

      // Update parent list
      setImagesList(prev => [...prev, registeredImage]);

      // Complete upload status
      setUploadingFiles(prev => {
        if (!prev[uploadId]) return prev;
        return {
          ...prev,
          [uploadId]: { ...prev[uploadId], progress: 100, status: 'completed' }
        };
      });

      // Remove from active uploads list after 3 seconds
      setTimeout(() => {
        setUploadingFiles(prev => {
          const copy = { ...prev };
          delete copy[uploadId];
          return copy;
        });
      }, 3000);

      // Clean up cached File reference since it succeeded
      delete fileObjectsRef.current[uploadId];

    } catch (err: any) {
      console.error(`Upload error for file ${file.name}:`, err);

      const errMsg = err.response?.data?.detail ||
        err.response?.data?.error?.message ||
        err.message ||
        'Upload failed';

      setUploadingFiles(prev => {
        if (!prev[uploadId]) return prev;
        return {
          ...prev,
          [uploadId]: {
            ...prev[uploadId],
            status: 'failed',
            error: errMsg
          }
        };
      });
    }
  };

  // Click handler to retry failed uploads
  const handleRetryUpload = (uploadId: string) => {
    const file = fileObjectsRef.current[uploadId];
    if (file) {
      uploadSingleFile(uploadId, file);
    } else {
      alert("Source file reference is no longer in memory. Please drag the file in again.");
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!session) return;

    const isValidFormat = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/jpg'].includes(file.type) ||
      file.name.toLowerCase().endsWith('.svg') ||
      file.name.toLowerCase().endsWith('.png') ||
      file.name.toLowerCase().endsWith('.jpg') ||
      file.name.toLowerCase().endsWith('.jpeg');

    if (!isValidFormat) {
      setLogoError('Unsupported logo format. Please upload SVG, PNG, or JPEG.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setLogoError('Logo file size exceeds the 25MB limit.');
      return;
    }

    try {
      setLogoUploading(true);
      setLogoProgress(5);
      setLogoError(null);

      // 1. Fetch Cloudinary secure signature
      const signatureData = await uploadService.getCloudinarySignature(session.id);

      // 2. Perform direct upload to Cloudinary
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
          const scaledPercent = Math.min(90, 5 + Math.round(percent * 0.85));
          setLogoProgress(scaledPercent);
        }
      });

      const { secure_url, public_id } = response.data;
      const previewUrl = secure_url; // Direct uncompressed url

      setLogoProgress(95);

      // 3. Register logo on Django backend action
      const res = await apiClient.post(`/uploads/sessions/${session.id}/register-logo/`, {
        original_image_url: secure_url,
        preview_image_url: previewUrl,
        cloudinary_public_id: public_id
      });

      setLogoPreviewUrl(previewUrl);
      setLogoProgress(100);
      setLogoUploading(false);

      // Update local session reference
      setSession(res.data.data);

    } catch (err: any) {
      console.error('Logo upload error:', err);
      setLogoError(err.response?.data?.detail || 'Failed to upload engraving logo.');
      setLogoUploading(false);
    }
  };

  const handleLogoDelete = async () => {
    if (!session || session.is_confirmed) return;
    if (!confirm('Are you sure you want to remove the logo engraving asset?')) return;

    try {
      setLogoUploading(true);
      const res = await apiClient.post(`/uploads/sessions/${session.id}/delete-logo/`);
      setLogoPreviewUrl(null);
      setLogoUploading(false);
      setLogoError(null);

      // Update local session reference
      setSession(res.data.data);
    } catch (err: any) {
      console.error('Failed to delete logo:', err);
      alert('Could not remove logo. Please try again.');
      setLogoUploading(false);
    }
  };

  const removeImage = async (imageId: string) => {
    if (!session || session.is_confirmed) return;

    if (!confirm('Are you sure you want to remove this photograph from the print session?')) return;

    try {
      // Temporarily remove from UI
      setImagesList(prev => prev.filter(img => img.id !== imageId));
      await uploadService.removeUploadedImage(session.id, imageId);
    } catch (err) {
      console.error('Failed to delete image:', err);
      // Reload session to recover correct state
      const reloaded = await uploadService.getUploadSession(session.id);
      setImagesList([...reloaded.images].sort((a, b) => a.display_order - b.display_order));
      alert('Could not remove image. Please try again.');
    }
  };

  const handleReorder = async (newOrder: UploadedImage[]) => {
    if (!session || session.is_confirmed) return;

    // Update local visual state instantly
    setImagesList(newOrder);

    try {
      const ids = newOrder.map(img => img.id);
      await uploadService.reorderImages(session.id, ids);
    } catch (err) {
      console.error('Failed to save display order:', err);
      // Revert to original
      const reloaded = await uploadService.getUploadSession(session.id);
      setImagesList([...reloaded.images].sort((a, b) => a.display_order - b.display_order));
    }
  };

  const confirmUploadSession = async () => {
    if (!session || !product || session.is_confirmed) return;

    // Validate photo counts client-side before engaging layout confirm locking
    const minPhotos = product.min_photo_count ?? 0;
    const maxPhotos = product.max_photo_count ?? 100;

    if (imagesList.length < minPhotos) {
      alert(`This album requires a minimum of ${minPhotos} photos. You have uploaded ${imagesList.length} photos. Please upload more photos before locking.`);
      setConfirmModalOpen(false);
      return;
    }

    if (imagesList.length > maxPhotos) {
      alert(`This album allows a maximum of ${maxPhotos} photos. You have uploaded ${imagesList.length} photos. Please remove some photos before locking.`);
      setConfirmModalOpen(false);
      return;
    }

    try {
      setConfirmingSession(true);
      const lockedSession = await uploadService.confirmUploadSession(session.id);
      setSession(lockedSession);
      setImagesList([...lockedSession.images].sort((a, b) => a.display_order - b.display_order));
      setConfirmModalOpen(false);
    } catch (err: any) {
      console.error('Failed to confirm upload session:', err);
      alert(err.response?.data?.detail || 'Layout confirmation failed. Please verify files are correct.');
    } finally {
      setConfirmingSession(false);
    }
  };

  // Rendering Helper for file size
  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  if (authLoading || loading) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="space-y-6 max-w-xl w-full px-4 text-center">
          <span className="font-sans text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Opening Q Albums Upload Deck...
          </span>
          <Skeleton variant="image" className="h-[200px] w-full" />
          <div className="space-y-2">
            <Skeleton variant="text" className="w-2/3 mx-auto h-4" />
            <Skeleton variant="text" className="w-1/2 mx-auto h-4" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const queryStr = typeof window !== 'undefined' ? window.location.search : '';
    const redirectUrl = `/login?redirect=${encodeURIComponent(`/albums/${slug}/upload${queryStr}`)}`;

    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="max-w-md w-full mx-4 border border-luxury-border/30 bg-white p-10 text-center space-y-8 shadow-[0_12px_40px_rgba(28,28,28,0.02)]">
          <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold">
            <Lock size={18} />
          </div>

          <div className="space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.2em] font-semibold text-gold">
              Secure Client Suite
            </span>
            <h1 className="font-poppins text-2xl font-light text-charcoal">
              Authentication Required
            </h1>
            <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">
              To associate high-resolution wedding prints with your bespoke physical albums, please verify your customer login profile.
            </p>
          </div>

          <Link href={redirectUrl} className="block">
            <Button variant="primary" className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-5">
              Access Upload page
            </Button>
          </Link>

          <Link href={`/albums/${slug}`} className="block text-[10px] uppercase tracking-widest text-neutral-400 font-semibold hover:text-charcoal transition-colors">
            Return to Product
          </Link>
        </div>
      </div>
    );
  }

  if (error || !product || !session) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-sm border border-luxury-border/30 bg-white p-10">
          <div className="w-10 h-10 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={18} />
          </div>
          <p className="text-xs text-neutral-500 font-sans tracking-wide leading-relaxed">
            {error || 'Unable to open your upload session. Please contact the print studio support.'}
          </p>
          <Link href={`/albums/${slug}`} className="inline-flex items-center gap-2 text-xs font-sans uppercase font-semibold text-gold">
            <ArrowLeft size={14} />
            <span>Return to Album</span>
          </Link>
        </div>
      </div>
    );
  }

  // Count active uploads
  const uploadingCount = Object.values(uploadingFiles).filter(f => f.status === 'uploading').length;

  return (
    <div className="w-full bg-warm-white text-charcoal min-h-screen">
      <div className="luxury-container px-4 space-y-12">

        {/* Navigation Breadcrumb */}
        <div>
          <Link href={`/albums/${slug}`} className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-semibold text-neutral-400 hover:text-charcoal transition-colors group">
            <ArrowLeft size={12} className="transform transition-transform group-hover:-translate-x-1 duration-300" />
            <span>Back to Album Details</span>
          </Link>
        </div>

        {/* 1. Header Information */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-luxury-border/30 pb-8">
          <div className="lg:col-span-8 space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-gold flex items-center gap-1">
              <Sparkles size={10} className="fill-gold" />
              <span>Photo Upload Panel</span>
            </span>
            <h1 className="font-poppins text-3xl md:text-4xl font-light tracking-wide text-charcoal">
              {product.title}
            </h1>
            <p className="font-poppins text-xs text-neutral-500 max-w-2xl leading-relaxed font-light">
              Submit your original, uncompressed wedding photographs. Q Albums preserves 100% of your original high-resolution files without compression for flawless physical print output. Reorder spreads as they should appear in print.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            {session.is_confirmed ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 border border-gold/30 bg-gold-light/40 text-gold-hover text-[10px] font-poppins uppercase font-semibold tracking-wider animate-fade-in">
                <Lock size={12} />
                <span>Confirmed & Locked for Print</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-2 border border-luxury-border text-neutral-500 text-[10px] font-poppins uppercase font-semibold tracking-wider">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Upload Draft Active</span>
              </div>
            )}
          </div>
        </div>

        {/* 2. Guidelines & Printing Parameters Accordion */}
        <div className="border border-luxury-border/30 bg-white p-6 transition-all duration-300">
          <button
            onClick={() => setShowGuidelines(!showGuidelines)}
            className="w-full flex justify-between items-center text-left"
          >
            <div className="flex items-center gap-2 text-xs font-poppins uppercase tracking-widest text-charcoal font-semibold">
              <FileImage size={14} className="text-gold" />
              <span>Studio Printing Guidelines</span>
            </div>
            <span className="text-[10px] uppercase tracking-widest text-gold font-semibold">
              {showGuidelines ? 'Hide Spreads Spec' : 'Show Spreads Spec'}
            </span>
          </button>

          <AnimatePresence>
            {showGuidelines && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 mt-4 border-t border-luxury-border/20 text-xs font-poppins font-light text-neutral-600">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-charcoal uppercase tracking-wider text-[10px]">Print Resolution & Size</h4>
                    <p className="leading-relaxed text-neutral-500">
                      Upload uncompressed files in high-resolution JPEG, PNG, TIFF, or WEBP. Our industrial production engines require a minimum of 300 DPI layout precision. Maximum file size is limited to <strong className="text-charcoal">25MB</strong>.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-charcoal uppercase tracking-wider text-[10px]">Sequencing & Drag Reorder</h4>
                    <p className="leading-relaxed text-neutral-500">
                      The order of files in your grid dictates their actual physical sequence in your physical album. Grab any image and drag to adjust its spread position dynamically. Max limit is <strong className="text-charcoal">100 images</strong>.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-charcoal uppercase tracking-wider text-[10px]">Permanent Layout Lock</h4>
                    <p className="leading-relaxed text-neutral-500">
                      Confirming your upload session permanently locks the print layout. Once locked, the workspace becomes read-only to prevent formatting deviations during alignment and print production.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left/Middle Workspace: Upload & Preview Sequence */}
          <div className="lg:col-span-2 space-y-8">

            {/* Optional Logo Engraving Upload Deck (Only if supported) */}
            {product.is_logo_engraving_supported && (
              <div className="border border-[#E5DEC9]/30 bg-white p-6 space-y-4 shadow-[0_8px_30px_rgba(28,28,28,0.01)] rounded-[20px]">
                <div className="flex justify-between items-center pb-3 border-b border-[#E5DEC9]/20">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-[#BA9A73] fill-[#BA9A73]/10" />
                    <div>
                      <h3 className="font-poppins text-xs font-semibold uppercase tracking-wider text-charcoal">
                        Logo Engraving Asset (Optional)
                      </h3>
                      <p className="font-poppins text-[10px] text-neutral-400 font-light mt-0.5">
                        High-resolution SVG, PNG, or JPEG format (Max 25MB)
                      </p>
                    </div>
                  </div>
                  
                  {logoPreviewUrl && !session.is_confirmed && (
                    <button
                      onClick={handleLogoDelete}
                      className="text-[10px] font-poppins uppercase tracking-wider text-red-500 font-bold hover:text-red-600 transition-colors cursor-pointer"
                    >
                      Remove Logo
                    </button>
                  )}
                </div>

                {logoPreviewUrl ? (
                  /* Logo Preview Display */
                  <div className="flex items-center gap-4 bg-[#F9F6F0]/50 p-4 border border-[#E5DEC9]/30 rounded-xl animate-fade-in">
                    <div className="relative w-16 h-16 bg-white border border-[#E5DEC9]/40 overflow-hidden flex-shrink-0 flex items-center justify-center p-2 rounded-lg">
                      <Image
                        src={logoPreviewUrl}
                        alt="Logo preview"
                        fill
                        sizes="64px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="space-y-1 font-sans text-left">
                      <span className="text-[10px] text-emerald-600 font-semibold block uppercase tracking-wider flex items-center gap-1">
                        <Check size={10} className="stroke-[3]" /> Registered for Engraving
                      </span>
                      <p className="text-[10px] text-neutral-400 font-light">
                        Our studio alignment experts will scale and engrave this high-res asset onto your album cover.
                      </p>
                    </div>
                  </div>
                ) : logoUploading ? (
                  /* Logo Uploading Progress */
                  <div className="py-6 space-y-3 text-center">
                    <div className="flex justify-between items-center text-[10px] font-sans px-2">
                      <span className="text-[#BA9A73] animate-pulse">Uploading engraving logo...</span>
                      <span className="font-bold">{logoProgress}%</span>
                    </div>
                    <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-[#BA9A73] h-full transition-all duration-300"
                        style={{ width: `${logoProgress}%` }}
                      />
                    </div>
                  </div>
                ) : session.is_confirmed ? (
                  /* Session Locked & No Logo Uploaded */
                  <div className="py-4 text-center font-sans text-neutral-400 text-xs">
                    No logo engraving requested for this order.
                  </div>
                ) : (
                  /* Dropzone Area for Logo */
                  <div className="relative w-full py-8 px-4 border border-dashed border-[#E5DEC9] hover:border-[#BA9A73]/50 transition-all duration-300 flex flex-col items-center justify-center text-center bg-[#F9F6F0]/30 hover:bg-[#F9F6F0]/50 rounded-xl cursor-pointer group">
                    <input
                      type="file"
                      accept="image/svg+xml,image/png,image/jpeg,image/jpg"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleLogoUpload(e.target.files[0]);
                        }
                      }}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="space-y-2 max-w-xs">
                      <Upload size={14} className="text-[#BA9A73]/70 group-hover:text-[#BA9A73] transition-colors mx-auto" />
                      <h4 className="font-poppins text-[11px] text-charcoal font-medium">
                        Upload custom SVG / vector logo
                      </h4>
                      <p className="font-poppins text-[9px] text-neutral-400 font-light leading-relaxed">
                        Drag or browse cover emblem files. Strictly up to 25MB (SVG/PNG preferred).
                      </p>
                    </div>
                  </div>
                )}

                {logoError && (
                  <span className="text-[10px] font-sans text-red-500 flex items-center gap-1 animate-fade-in mt-1">
                    <AlertTriangle size={10} /> {logoError}
                  </span>
                )}
              </div>
            )}

            {/* Upload Area Dropzone */}
            {!session.is_confirmed && (
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`relative w-full py-16 px-4 border border-dashed transition-all duration-500 flex flex-col items-center justify-center text-center cursor-pointer bg-white group ${isDraggingOver
                  ? 'border-gold bg-gold-light/20 scale-[1.01]'
                  : 'border-luxury-border hover:border-gold/50'
                  }`}
              >
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/tiff,image/webp"
                  onChange={onFileSelect}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={uploadingCount > 0}
                />

                <div className="space-y-4 max-w-sm">
                  <div className="w-12 h-12 rounded-full border border-luxury-border flex items-center justify-center mx-auto text-neutral-400 group-hover:text-gold transition-colors duration-500 group-hover:border-gold/30">
                    <Upload size={18} className="transform transition-transform duration-500 group-hover:-translate-y-1" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-poppins text-sm text-charcoal font-medium">
                      Drag & Drop Photographic Spreads
                    </h3>
                    <p className="font-poppins text-[10px] text-neutral-400 font-light leading-relaxed">
                      or click to browse local wedding catalog. Custom supports JPG, PNG, WEBP & TIFF (Strictly up to 25MB per file).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Progress Linear Rails */}
            {Object.keys(uploadingFiles).length > 0 && (
              <div className="border border-luxury-border/30 bg-white p-6 space-y-4 animate-fade-in">
                <span className="font-poppins text-[10px] uppercase tracking-wider font-semibold text-gold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                  <span>Concurrent Printing Upload Deck ({uploadingCount} Active)</span>
                </span>

                <div className="divide-y divide-luxury-border/20 max-h-60 overflow-y-auto pr-2">
                  {Object.values(uploadingFiles).map((file) => (
                    <div key={file.id} className="py-3 flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs font-sans">
                        <span className="truncate max-w-xs font-medium text-neutral-700">{file.name}</span>
                        <span className="text-neutral-400 text-[10px]">{formatBytes(file.size)}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex-grow bg-neutral-100 h-1 relative">
                          <motion.div
                            className={`h-full absolute left-0 top-0 transition-all duration-300 ${file.status === 'failed' ? 'bg-red-500' : 'bg-gold'
                              }`}
                            style={{ width: `${file.progress}%` }}
                          />
                        </div>

                        <div className="w-24 text-right text-[10px] font-sans font-semibold flex items-center justify-end gap-2">
                          {file.status === 'failed' && (
                            <>
                              <span className="text-red-500">Failed</span>
                              <button
                                onClick={() => handleRetryUpload(file.id)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 border border-gold/40 text-gold-hover hover:bg-gold-light transition-colors text-[9px] uppercase font-bold tracking-wider cursor-pointer"
                                title="Retry upload"
                              >
                                <RefreshCw size={8} /> Retry
                              </button>
                            </>
                          )}
                          {file.status === 'completed' && (
                            <span className="text-emerald-500 flex items-center justify-end gap-1 animate-fade-in">
                              <Check size={10} /> Uploaded
                            </span>
                          )}
                          {file.status === 'uploading' && (
                            <span className="text-gold animate-pulse">{file.progress}%</span>
                          )}
                          {file.status === 'pending' && (
                            <span className="text-neutral-400">Queued</span>
                          )}
                        </div>
                      </div>

                      {file.error && (
                        <span className="text-[9px] font-sans text-red-500 mt-1 flex items-center gap-1 animate-fade-in">
                          <AlertTriangle size={8} /> {file.error}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drag & Drop Visual Gallery Sequence */}
            <div className="space-y-4">
              <div className="flex justify-between items-baseline">
                <h3 className="font-poppins text-lg font-medium text-charcoal">
                  Uploaded Photo Layout ({imagesList.length} total)
                </h3>
                {!session.is_confirmed && imagesList.length > 1 && (
                  <span className="font-poppins text-[9px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <GripVertical size={10} /> Drag items to rearrange page layout
                  </span>
                )}
              </div>

              {imagesList.length === 0 ? (
                <div className="border border-luxury-border/20 bg-white py-16 px-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-beige/50 border border-gold/10 flex items-center justify-center mx-auto text-gold/60 mb-4">
                    <FileImage size={16} />
                  </div>
                  <h4 className="font-poppins text-sm font-medium text-charcoal">No spreads uploaded yet</h4>
                  <p className="font-poppins text-[10px] text-neutral-400 max-w-xs mx-auto mt-2 leading-relaxed">
                    Upload your high-res photographs above. Your print-ready layouts will render sequentially below.
                  </p>
                </div>
              ) : session.is_confirmed ? (
                /* Read-Only Grid once session is locked */
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 animate-fade-in">
                  {imagesList.map((img, index) => (
                    <div
                      key={img.id}
                      className="border border-luxury-border/30 bg-white p-3 aspect-[4/3] relative group overflow-hidden"
                    >
                      <div className="relative w-full h-full bg-neutral-50 overflow-hidden">
                        <Image
                          src={img.preview_image_url}
                          alt={`Spread ${index + 1}`}
                          fill
                          sizes="(max-width: 640px) 50vw, 33vw"
                          className="object-cover"
                          priority={index < 6}
                        />
                      </div>
                      <div className="absolute top-5 left-5 bg-charcoal/80 text-warm-white text-[9px] font-sans px-2 py-0.5 tracking-wider font-semibold">
                        Photo {index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Reorderable Interactive Grid when in draft state */
                <Reorder.Group
                  axis="y"
                  values={imagesList}
                  onReorder={handleReorder}
                  className="space-y-4"
                >
                  {imagesList.map((img, index) => (
                    <Reorder.Item
                      key={img.id}
                      value={img}
                      className="border border-luxury-border/30 bg-white p-4 flex items-center gap-4 cursor-grab active:cursor-grabbing hover:border-gold/30 hover:shadow-[0_4px_20px_rgba(197,168,128,0.03)] transition-all duration-300 relative group"
                    >
                      {/* Visual display index */}
                      <div className="font-sans text-[11px] font-semibold text-neutral-400 w-8">
                        #{index + 1}
                      </div>

                      {/* Image Thumbnail Preview */}
                      <div className="relative w-20 aspect-[4/3] bg-neutral-50 border border-luxury-border/20 overflow-hidden flex-shrink-0">
                        <Image
                          src={img.preview_image_url}
                          alt={`Spread ${index + 1}`}
                          fill
                          sizes="100px"
                          className="object-cover"
                        />
                      </div>

                      {/* Info & Public ID details */}
                      <div className="flex-grow font-sans text-left space-y-1">
                        <span className="text-[10px] text-neutral-400 font-semibold block uppercase tracking-wider">
                          Print Image
                        </span>
                        {/* <span className="text-[10px] text-neutral-600 block truncate max-w-xs font-mono">
                          {img.cloudinary_public_id}
                        </span> */}
                      </div>

                      {/* Dragger and Remover Controls */}
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => removeImage(img.id)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors duration-300 cursor-pointer"
                          title="Remove photographic spread"
                        >
                          <X size={14} />
                        </button>

                        <div className="text-neutral-300 group-hover:text-gold transition-colors duration-300 pr-2">
                          <GripVertical size={16} />
                        </div>
                      </div>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              )}
            </div>

          </div>

          {/* Right Workspace: Status, Metadata & Locks */}
          <div className="space-y-6">

            {/* Session Detail Information Card */}
            <div className="border border-luxury-border/30 bg-white p-6 space-y-6">
              <h3 className="font-poppins text-sm font-semibold uppercase tracking-widest text-charcoal/80 pb-3 border-b border-luxury-border/20">
                Workspace Status
              </h3>

              <div className="space-y-4 font-sans text-xs">
                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Client Account</span>
                  <span className="font-medium text-neutral-800 truncate max-w-[150px]">{user?.email}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Bespoke Album</span>
                  <span className="font-medium text-neutral-800">{product.title}</span>
                </div>

                {/* <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Upload Draft ID</span>
                  <span className="font-medium text-neutral-800 font-mono text-[9px] truncate max-w-[150px]">{session.id}</span>
                </div> */}

                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Original Quality</span>
                  <span className="font-medium text-gold font-semibold uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 size={10} className="text-emerald-500 fill-emerald-500/20" />
                    <span>Uncompressed</span>
                  </span>
                </div>

                <div className="flex justify-between py-1">
                  <span className="text-neutral-400 font-light">Volume Size</span>
                  <span className="font-medium text-neutral-800">{imagesList.length} Photographs</span>
                </div>

                {(product.min_photo_count !== undefined || product.max_photo_count !== undefined) && (
                  <div className="flex justify-between py-1 border-t border-luxury-border/10 pt-1">
                    <span className="text-neutral-400 font-light">Required Photos</span>
                    <span className="font-medium text-[#BA9A73]">
                      {product.min_photo_count ?? 0} - {product.max_photo_count ?? 100}
                    </span>
                  </div>
                )}
              </div>

              {/* Status Specific Deck Actions */}
              <div className="pt-6 border-t border-luxury-border/20">
                {session.is_confirmed ? (
                  <div className="space-y-6 text-center animate-fade-in">
                    <div className="space-y-4">
                      <div className="mx-auto w-10 h-10 rounded-full border border-gold/30 bg-gold-light/40 flex items-center justify-center text-gold">
                        <Lock size={16} />
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-serif text-sm font-medium text-charcoal">Layout Confirmed & Locked</h4>
                        <p className="font-sans text-[10px] text-neutral-400 leading-relaxed font-light">
                          This layout sequence is permanent. Images are compiled and queued in physical high-resolution format for print production.
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-4 flex items-center justify-center gap-2"
                      onClick={handleAddToCartAndCheckout}
                    >
                      <Sparkles size={12} className="fill-charcoal" />
                      <span>{flowParam === 'buy-now' ? 'Proceed to Checkout' : 'Add to Cart & Checkout'}</span>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-amber-50/50 p-4 border border-amber-500/10 rounded-none text-left space-y-2">
                      <span className="font-sans text-[9px] uppercase tracking-wider text-amber-600 font-semibold flex items-center gap-1">
                        <AlertTriangle size={10} />
                        <span>Confirmation Disclaimer</span>
                      </span>
                      <p className="font-sans text-[10px] text-amber-700/80 leading-relaxed font-light">
                        Confirming your layout sequence permanently locks the prints from edits or deletes. Final layout metrics are verified against your order configurations.
                      </p>
                    </div>

                    <Button
                      variant="primary"
                      className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-4 flex items-center justify-center gap-2"
                      disabled={imagesList.length === 0 || uploadingCount > 0}
                      onClick={() => setConfirmModalOpen(true)}
                    >
                      <Lock size={12} />
                      <span>Confirm & Lock Layout</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Back CTA Button */}
            <div className="text-center">
              <Link href={`/albums/${slug}`} className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-neutral-400 font-semibold hover:text-charcoal transition-all">
                <span>Return to Product Details</span>
              </Link>
            </div>

          </div>

        </div>

      </div>

      {/* Irreversible Confirm Lock Warning Modal Dialog */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white max-w-md w-full border border-luxury-border p-8 text-center space-y-6 shadow-2xl"
          >
            <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold bg-gold-light/40">
              <Lock size={18} />
            </div>

            <div className="space-y-2">
              <span className="font-sans text-[10px] uppercase tracking-[0.25em] font-semibold text-gold">
                Irreversible Permanent Lock
              </span>
              <h3 className="font-serif text-xl font-light text-charcoal">
                Confirm Album Photographic Spreads?
              </h3>
              <p className="font-sans text-xs text-neutral-500 leading-relaxed font-light">
                This locks your layout of <strong className="text-charcoal font-semibold">{imagesList.length} print photographs</strong> permanently. Once confirmed, you will not be able to delete, reorder, or add new spreads as they are sent to production.
              </p>
            </div>

            <div className="flex gap-4 pt-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="flex-1 py-3 text-[10px] font-sans font-semibold uppercase border border-luxury-border text-charcoal hover:bg-neutral-50 transition-colors"
                disabled={confirmingSession}
              >
                Back To Draft
              </button>

              <Button
                variant="primary"
                className="flex-1 py-3 rounded-none bg-gold text-charcoal hover:bg-gold-light flex items-center justify-center gap-1.5"
                isLoading={confirmingSession}
                onClick={confirmUploadSession}
              >
                <Check size={12} />
                <span>Lock Prints</span>
              </Button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
