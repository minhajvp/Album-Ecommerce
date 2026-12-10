'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { 
  ArrowLeft, 
  MapPin, 
  Mail, 
  Phone, 
  Calendar, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  Image as ImageIcon,
  Loader2,
  ChevronRight,
  TrendingUp,
  XCircle
} from 'lucide-react';
import { Skeleton } from '@/components/skeletons/Skeletons';
import orderService from '@/services/orderService';
import { Order, OrderStatus } from '@/types/order';

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Payment',
  paid: 'Paid / Upload Pending',
  uploaded: 'Photos Uploaded',
  in_production: 'In Production',
  printed: 'Printed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['uploaded', 'cancelled'],
  uploaded: ['in_production', 'cancelled'],
  in_production: ['printed', 'cancelled'],
  printed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AdminOrderDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [transitioning, setTransitioning] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchOrderDetail = async () => {
    setLoading(true);
    try {
      const data = await orderService.getAdminOrderById(id);
      setOrder(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch the order details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetail();
  }, [id]);

  const handleStatusTransition = async (newStatus: OrderStatus) => {
    setTransitioning(true);
    setSuccessMsg(null);
    try {
      const updatedOrder = await orderService.updateOrderStatus(id, newStatus);
      setOrder(updatedOrder);
      setSuccessMsg(`Order status successfully transitioned to "${ORDER_STATUS_LABELS[newStatus]}"`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error?.message || 'Failed to transition order status.');
    } finally {
      setTransitioning(false);
    }
  };

  const handleSendPaymentReminder = async () => {
    setSendingReminder(true);
    setSuccessMsg(null);
    try {
      await orderService.sendPaymentReminder(id);
      setSuccessMsg("Payment pending reminder email has been successfully sent to the customer!");
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to dispatch payment reminder email.');
    } finally {
      setSendingReminder(false);
    }
  };

  const handleDownloadPackage = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const blob = await orderService.downloadPackage(id);
      
      // Force direct browser download trigger
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `qalbums_order_${id}_assets.zip`);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      setDownloadError('Could not pack/stream files. Verify if client completed upload.');
    } finally {
      setDownloading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'KWD',
      minimumFractionDigits: 3,
    }).format(val).replace('KWD', 'KD');
  };

  if (loading) {
    return (
      <div className="space-y-8 font-poppins p-2">
        <Skeleton className="h-4 w-24" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-60 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
        <AlertCircle size={40} className="text-red-500 stroke-[1.5]" />
        <h3 className="font-poppins text-lg font-medium text-charcoal">Order Review Failed</h3>
        <p className="text-xs text-neutral-500 max-w-sm">{error || 'An unexpected error occurred.'}</p>
        <Link href="/admin/orders" className="text-xs uppercase tracking-wider font-semibold text-gold underline">
          Back to Registry
        </Link>
      </div>
    );
  }

  const nextStatusOptions = NEXT_STATUS_MAP[order.status] || [];
  const currentUploadSession = order.items.find(item => item.upload_session)?.upload_session;
  const originalImages = currentUploadSession?.images || [];

  return (
    <div className="space-y-6 font-poppins pb-16">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-neutral-400 hover:text-gold transition-colors">
            <ArrowLeft size={10} /> Back to Registry
          </Link>
          <h1 className="font-poppins text-xl font-semibold text-charcoal">
            Review Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-[10px] text-neutral-500 tracking-wider">
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 border text-[9px] uppercase tracking-widest font-bold ${
            order.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/40' :
            order.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200/40' :
            order.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200/40' :
            order.status === 'paid' ? 'bg-purple-50 text-purple-700 border-purple-200/40' :
            'bg-blue-50 text-blue-700 border-blue-200/40'
          }`}>
            Status: {order.status_display}
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle size={14} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Details & Uploads */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Order Items List */}
          <Card className="p-6">
            <h3 className="font-poppins text-base font-semibold text-charcoal border-b border-luxury-border/20 pb-4 mb-4">
              Keepsake Specifications
            </h3>
            <div className="divide-y divide-luxury-border/10 space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="pt-4 first:pt-0 flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-1.5">
                    <h4 className="font-poppins text-sm font-semibold text-charcoal">
                      {item.product.title}
                    </h4>
                    <p className="text-[11px] text-neutral-500 max-w-lg leading-relaxed">
                      {item.product.short_description}
                    </p>
                    
                    {/* Material Spec sheet */}
                    {item.product.specification && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-1 gap-x-4 bg-neutral-50 p-2.5 border border-luxury-border/20 text-[10px] text-neutral-500">
                        <div>Size: <span className="font-bold text-charcoal">{item.product.specification.album_size}</span></div>
                        <div>Material: <span className="font-bold text-charcoal">{item.product.specification.material_type}</span></div>
                        <div>Paper: <span className="font-bold text-charcoal">{item.product.specification.paper_quality}</span></div>
                        <div>Pages: <span className="font-bold text-charcoal">{item.product.specification.number_of_pages}</span></div>
                        <div>Binding: <span className="font-bold text-charcoal">{item.product.specification.binding_type}</span></div>
                        <div>Finish: <span className="font-bold text-charcoal">{item.product.specification.finish_type}</span></div>
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs text-neutral-500">
                      {formatCurrency(parseFloat(item.price))} × {item.quantity}
                    </div>
                    <div className="text-sm font-poppins font-bold text-charcoal mt-1">
                      {formatCurrency(parseFloat(item.price) * item.quantity)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-luxury-border/20 mt-6 pt-4 flex justify-between items-center bg-neutral-50/50 -mx-6 -mb-6 p-6">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500">Total Transaction Value</span>
              <span className="font-poppins text-lg font-bold text-charcoal">{formatCurrency(parseFloat(order.total_amount))}</span>
            </div>
          </Card>

          {/* Linked Upload Session Asset Reviews */}
          <Card className="p-6">
            <div className="flex justify-between items-center border-b border-luxury-border/20 pb-4 mb-4">
              <div>
                <h3 className="font-poppins text-base font-semibold text-charcoal">
                  Customer Upload Session
                </h3>
                <p className="text-[10px] text-neutral-400 mt-0.5">
                  Original print-ready lay-flat sequence verification
                </p>
              </div>
              
              {currentUploadSession ? (
                <span className={`px-2 py-0.5 border text-[9px] uppercase tracking-widest font-semibold ${
                  currentUploadSession.is_confirmed ? 'bg-emerald-50 text-emerald-700 border-emerald-200/40' : 'bg-amber-50 text-amber-700 border-amber-200/40'
                }`}>
                  {currentUploadSession.is_confirmed ? 'Confirmed / Locked' : 'Draft / Modifiable'}
                </span>
              ) : (
                <span className="px-2 py-0.5 border text-[9px] uppercase tracking-widest font-semibold bg-neutral-50 text-neutral-400">
                  No Session
                </span>
              )}
            </div>

            {!currentUploadSession ? (
              <div className="p-8 text-center text-neutral-400 text-xs">
                No uploads are registered for this order yet.
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Stats */}
                <div className="flex items-center gap-6 text-xs text-neutral-500">
                  <div>Images Uploaded: <span className="font-bold text-charcoal">{originalImages.length}/100</span></div>
                  <div>Confirmed Date: <span className="font-bold text-charcoal">{currentUploadSession.confirmed_at ? new Date(currentUploadSession.confirmed_at).toLocaleDateString() : 'Pending final confirmation'}</span></div>
                </div>

                {/* Thumbnails Gallery */}
                {originalImages.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-neutral-200 text-neutral-400 text-xs flex flex-col items-center gap-2">
                    <ImageIcon size={24} className="stroke-[1]" />
                    <span>Upload session holds zero photos currently. Client is preparing uploads.</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h4 className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Sequenced Print Gallery</h4>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
                      {originalImages.map((image) => (
                        <div key={image.id} className="relative group aspect-square bg-neutral-100 border border-luxury-border/30 overflow-hidden">
                          <img
                            src={image.preview_image_url}
                            alt={`Print ${image.display_order}`}
                            className="object-cover w-full h-full hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute bottom-1 left-1 bg-black/70 text-white font-mono text-[8px] px-1 py-0.5">
                            #{image.display_order}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Logo Engraving Asset Preview */}
          {currentUploadSession?.logo_preview_url && (
            <Card className="p-6">
              <div className="flex justify-between items-center border-b border-luxury-border/20 pb-4 mb-4">
                <div>
                  <h3 className="font-poppins text-base font-semibold text-charcoal flex items-center gap-2">
                    <ImageIcon size={16} className="text-gold" /> Logo Engraving Asset
                  </h3>
                  <p className="text-[10px] text-neutral-400 mt-0.5">
                    High-resolution custom vector cover logo submitted by the customer
                  </p>
                </div>
                <a
                  href={currentUploadSession.logo_image_url || currentUploadSession.logo_preview_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-charcoal bg-charcoal text-white text-[9px] uppercase tracking-wider font-bold hover:bg-charcoal/90 transition-colors"
                >
                  <Download size={10} /> Open Original Logo
                </a>
              </div>

              <div className="flex items-center gap-4 bg-neutral-50 p-4 border border-luxury-border/20 rounded-lg animate-fade-in">
                <div className="relative w-20 h-20 bg-white border border-luxury-border/20 overflow-hidden flex-shrink-0 flex items-center justify-center p-2 rounded">
                  <img
                    src={currentUploadSession.logo_preview_url}
                    alt="Customer engraving logo"
                    className="object-contain w-full h-full"
                  />
                </div>
                <div className="space-y-1 font-sans text-xs">
                  <span className="text-[10px] text-emerald-600 font-semibold block uppercase tracking-wider">
                    Asset Verified & Preserved
                  </span>
                  <p className="text-[10px] text-neutral-500 font-light leading-relaxed">
                    Download the full ZIP package below to obtain this raw vector/image file in its original quality alongside the high-res photographs.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Status Controls & Courier details */}
        <div className="space-y-6">
          
          {/* Status Progression Control */}
          <Card className="p-6 border border-gold/20">
            <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4 flex items-center gap-2">
              <TrendingUp size={14} className="text-gold" /> Operational Workflow
            </h3>

            {order.status === 'delivered' || order.status === 'cancelled' ? (
              <div className="p-4 bg-neutral-50 border border-neutral-200 text-neutral-400 text-xs text-center space-y-2">
                <CheckCircle size={20} className="mx-auto text-neutral-300" />
                <p>This transaction is in a final, locked status state: <strong>{order.status_display}</strong></p>
                <p className="text-[9px]">No further transitions can be executed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold block">Current milestone stage:</span>
                  <div className="p-3 border border-neutral-100 bg-neutral-50 text-xs font-semibold text-charcoal uppercase tracking-widest text-center">
                    {order.status_display}
                  </div>
                </div>

                {nextStatusOptions.length > 0 ? (
                  <div className="space-y-3 pt-2">
                    <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold block">Transition orders to:</span>
                    <div className="flex flex-col gap-2">
                      {nextStatusOptions.map((statusKey) => {
                        const isCancel = statusKey === 'cancelled';
                        return (
                          <button
                            key={statusKey}
                            onClick={() => handleStatusTransition(statusKey)}
                            disabled={transitioning}
                            className={`w-full py-2.5 border text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all ${
                              isCancel 
                                ? 'border-red-200 text-red-700 hover:bg-red-50/50' 
                                : 'border-gold text-gold hover:bg-gold/5'
                            } disabled:opacity-50`}
                          >
                            {transitioning ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : isCancel ? (
                              <XCircle size={12} />
                            ) : (
                              <CheckCircle size={12} />
                            )}
                            {ORDER_STATUS_LABELS[statusKey]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 italic">No valid state progressions available.</p>
                )}

                {order.status === 'pending' && (
                  <div className="pt-3 border-t border-luxury-border/10 mt-2">
                    <button
                      onClick={handleSendPaymentReminder}
                      disabled={sendingReminder}
                      className="w-full py-2.5 bg-gold hover:bg-gold/90 text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all select-none cursor-pointer duration-300 disabled:opacity-50"
                    >
                      {sendingReminder ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          <span>Sending Reminder...</span>
                        </>
                      ) : (
                        <>
                          <Mail size={12} />
                          <span>Send Payment Reminder</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Secure Bulk ZIP Packager Card */}
          <Card className="p-6">
            <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4 flex items-center gap-2">
              <Download size={14} className="text-gold" /> Archival Asset Exporter
            </h3>
            <p className="text-neutral-500 text-[11px] leading-relaxed mb-4">
              Compile and packaging all client-submitted photos in full, original-quality directly into a zipped archive for high-end album print production.
            </p>

            {downloadError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-[10px] flex items-start gap-2 mb-4">
                <AlertCircle size={12} className="text-red-600 shrink-0 mt-0.5" />
                <span>{downloadError}</span>
              </div>
            )}

            <button
              onClick={handleDownloadPackage}
              disabled={downloading || !currentUploadSession || originalImages.length === 0}
              className="w-full py-3 bg-charcoal text-white hover:bg-charcoal/90 disabled:bg-neutral-100 disabled:text-neutral-400 border border-charcoal text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all"
            >
              {downloading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Compressing Package...
                </>
              ) : (
                <>
                  <Download size={14} />
                  Download Assets (ZIP)
                </>
              )}
            </button>
          </Card>

          {/* Shipping destination metadata */}
          <Card className="p-6">
            <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4 flex items-center gap-2">
              <MapPin size={14} className="text-gold" /> Delivery Coordinates
            </h3>
            <div className="space-y-4 text-xs text-neutral-600">
              
              <div className="flex gap-3">
                <MapPin size={14} className="text-neutral-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-charcoal">{order.shipping_name}</div>
                  <div className="leading-relaxed text-[11px]">
                    {order.shipping_address}<br />
                    {order.shipping_city}, {order.shipping_country}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone size={14} className="text-neutral-400 shrink-0" />
                <span>{order.shipping_phone}</span>
              </div>

              <div className="flex items-center gap-3">
                <Mail size={14} className="text-neutral-400 shrink-0" />
                <a href={`mailto:${order.shipping_email}`} className="text-gold hover:underline">
                  {order.shipping_email}
                </a>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
