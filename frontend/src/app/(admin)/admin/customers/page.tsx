'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  Users, Search, CheckCircle2, Ban, Unlock, Loader2, AlertCircle, Download 
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { customerService, Customer } from '@/services/customerService';
import { Skeleton } from '@/components/skeletons/Skeletons';

function CustomersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const searchParam = searchParams.get('search') || '';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>(searchParam);
  const [exporting, setExporting] = useState<boolean>(false);

  // Toggling status tracking list to prevent multiple clicking issues
  const [togglingIds, setTogglingIds] = useState<{ [id: string]: boolean }>({});

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await customerService.getCustomers({
        search: searchParam,
        page: pageParam,
      });
      setCustomers(res.results);
      setTotalCount(res.count);
      setError(null);
    } catch (err) {
      console.error('Error fetching customers:', err);
      setError('Unable to load our registered customer profiles from the server.');
    } finally {
      setLoading(false);
    }
  }, [searchParam, pageParam]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await customerService.exportCustomersCsv({
        search: searchParam || undefined,
      });
      
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `qalbums_customers_directory_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      alert('Failed to export customer directory to CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (search) {
      params.set('search', search);
    } else {
      params.delete('search');
    }
    params.delete('page'); // Reset to page 1 for new search
    router.push(`/admin/customers?${params.toString()}`);
  };

  const handleToggleActive = async (customer: Customer) => {
    if (togglingIds[customer.id]) return;

    const actionText = customer.is_active ? 'block' : 'unblock';
    if (!window.confirm(`Are you sure you want to ${actionText} the customer account for "${customer.full_name}"?`)) {
      return;
    }

    try {
      setTogglingIds(prev => ({ ...prev, [customer.id]: true }));
      const updated = await customerService.toggleCustomerActive(customer.id);
      
      setCustomers(prev => 
        prev.map(c => c.id === customer.id ? updated : c)
      );
    } catch (err: any) {
      console.error('Error toggling customer status:', err);
      alert(err.response?.data?.detail || 'Failed to update customer account status.');
    } finally {
      setTogglingIds(prev => {
        const copy = { ...prev };
        delete copy[customer.id];
        return copy;
      });
    }
  };

  const totalPages = Math.ceil(totalCount / 30);
  const startEntry = totalCount === 0 ? 0 : (pageParam - 1) * 30 + 1;
  const endEntry = Math.min(pageParam * 30, totalCount);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`/admin/customers?${params.toString()}`);
  };

  return (
    <div className="space-y-6 w-full relative font-poppins">
      
      {/* 1. Header Area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <p className="text-xs text-neutral-400 tracking-wide uppercase font-semibold">
            Member Directory
          </p>
          <h1 className="text-2xl md:text-3xl font-medium text-charcoal">
            Customer Profiles
          </h1>
        </div>
        
        <button
          onClick={handleExportCsv}
          disabled={exporting || loading || customers.length === 0}
          className="px-4 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold flex items-center gap-2 border border-charcoal disabled:opacity-40 transition-colors select-none cursor-pointer duration-300 animate-fadeIn"
        >
          {exporting ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Download size={12} />
          )}
          <span>Export Directory (CSV)</span>
        </button>
      </div>

      {/* 2. Controls Section */}
      <form onSubmit={handleSearchSubmit} className="relative max-w-md bg-white border border-luxury-border/30">
        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          placeholder="Lookup members by name, email, or phone... (Press Enter)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs rounded-none focus:outline-none focus:border-gold bg-transparent"
        />
      </form>

      {/* 3. Profiles Display Panel */}
      {loading ? (
        <div className="bg-white border border-luxury-border/30 p-12 space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200/50 p-6 flex gap-3 text-red-700 max-w-lg animate-fadeIn">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-xs font-semibold">Connection Error</p>
            <p className="text-[11px] text-red-600/90 leading-relaxed">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchCustomers} className="border-red-200 hover:bg-red-100">
              Retry Connection
            </Button>
          </div>
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white border border-luxury-border/30 p-16 text-center space-y-4">
          <Users size={32} className="text-neutral-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-charcoal">No Accounts Registered</h3>
            <p className="text-[11px] text-neutral-400 max-w-xs mx-auto">
              {searchParam ? 'No customer profiles match your search criteria.' : 'No customer profiles exist in the system yet.'}
            </p>
          </div>
          {searchParam && (
            <Button variant="outline" size="sm" onClick={() => {
              setSearch('');
              router.push('/admin/customers');
            }}>
              Clear Lookup
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-luxury-border/30 overflow-x-auto shadow-[0_4px_24px_rgba(28,28,28,0.01)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 text-[10px] uppercase tracking-widest text-neutral-400 font-semibold border-b border-luxury-border/30">
                <th className="p-4 pl-6">Client Profile</th>
                <th className="p-4">Contact Details</th>
                <th className="p-4 text-center">Atelier Role</th>
                <th className="p-4 text-center">Account status</th>
                <th className="p-4 text-center pr-6">Management Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxury-border/20 text-neutral-600">
              {customers.map((customer) => {
                const isToggling = togglingIds[customer.id];
                return (
                  <tr key={customer.id} className="hover:bg-neutral-50/50 transition-colors">
                    
                    {/* Name & ID */}
                    <td className="p-4 pl-6 flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-medium ${
                        customer.is_active 
                          ? 'bg-gold/10 border-gold/20 text-gold-dark' 
                          : 'bg-red-50 border-red-200 text-red-600'
                      }`}>
                        {customer.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-semibold text-charcoal">{customer.full_name}</h4>
                        <p className="text-[9px] text-neutral-400 font-mono tracking-wider">#{customer.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                    </td>

                    {/* Contacts info */}
                    <td className="p-4">
                      <div className="space-y-0.5 text-[11px]">
                        <span className="font-medium text-neutral-800">{customer.email}</span>
                        <p className="text-[10px] text-neutral-400">{customer.phone_number}</p>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center justify-center px-2 py-0.5 text-[9px] uppercase tracking-wider font-semibold border ${
                        customer.is_staff 
                          ? 'bg-purple-50 border-purple-200 text-purple-700' 
                          : 'bg-neutral-100 border-neutral-200 text-neutral-500'
                      }`}>
                        {customer.is_staff ? 'Administrator' : 'Customer'}
                      </span>
                    </td>

                    {/* Active/Blocked Status */}
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center gap-1 justify-center px-2.5 py-0.5 text-[9px] uppercase tracking-widest font-semibold border ${
                        customer.is_active 
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                          : 'bg-red-50 border-red-200 text-red-700 font-bold'
                      }`}>
                        {customer.is_active ? (
                          <>
                            <CheckCircle2 size={10} className="stroke-[2.5]" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <Ban size={10} className="stroke-[2.5]" />
                            <span>Blocked</span>
                          </>
                        )}
                      </span>
                    </td>

                    {/* Toggle Lock status Actions */}
                    <td className="p-4 text-center pr-6">
                      {customer.is_staff ? (
                        <span className="text-[10px] text-neutral-400 italic">Self protected</span>
                      ) : (
                        <button
                          onClick={() => handleToggleActive(customer)}
                          disabled={isToggling}
                          className={`inline-flex items-center gap-1 justify-center h-8 px-4 border text-[10px] uppercase tracking-wider font-semibold transition-all select-none cursor-pointer duration-300 disabled:opacity-50 ${
                            customer.is_active 
                              ? 'border-red-200 text-red-700 hover:bg-red-50/50' 
                              : 'border-gold text-gold hover:bg-gold/5'
                          }`}
                        >
                          {isToggling ? (
                            <>
                              <Loader2 size={10} className="animate-spin" />
                              <span>Processing...</span>
                            </>
                          ) : customer.is_active ? (
                            <>
                              <Ban size={10} />
                              <span>Block User</span>
                            </>
                          ) : (
                            <>
                              <Unlock size={10} />
                              <span>Unblock User</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Elegant Pagination Footer */}
      {!loading && !error && totalCount > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 px-6 py-4 border border-luxury-border/30 bg-neutral-50/30 text-xs font-poppins bg-white">
          <div className="text-neutral-500 font-medium">
            Showing <span className="text-charcoal font-semibold">{startEntry}</span>–<span className="text-charcoal font-semibold">{endEntry}</span> of <span className="text-charcoal font-semibold">{totalCount}</span> luxury profiles
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pageParam - 1)}
                disabled={pageParam <= 1}
                className="px-3 py-1.5 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-luxury-border/40 disabled:hover:text-charcoal transition-all bg-white select-none cursor-pointer duration-300"
              >
                Previous
              </button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                  if (totalPages > 5 && Math.abs(p - pageParam) > 1 && p !== 1 && p !== totalPages) {
                    if (p === 2 && pageParam > 3) {
                      return <span key={`ellipsis-start`} className="px-1 text-neutral-400">...</span>;
                    }
                    if (p === totalPages - 1 && pageParam < totalPages - 2) {
                      return <span key={`ellipsis-end`} className="px-1 text-neutral-400">...</span>;
                    }
                    return null;
                  }
                  return (
                    <button
                      key={p}
                      onClick={() => handlePageChange(p)}
                      className={`w-7 h-7 flex items-center justify-center border text-[10px] font-semibold transition-all duration-300 ${
                        pageParam === p
                          ? 'border-gold bg-gold/5 text-gold font-bold'
                          : 'border-luxury-border/20 text-neutral-500 hover:border-luxury-border/60 hover:text-charcoal bg-white'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => handlePageChange(pageParam + 1)}
                disabled={pageParam >= totalPages}
                className="px-3 py-1.5 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-luxury-border/40 disabled:hover:text-charcoal transition-all bg-white select-none cursor-pointer duration-300"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-xs text-neutral-500">
        Loading member directory...
      </div>
    }>
      <CustomersContent />
    </Suspense>
  );
}
