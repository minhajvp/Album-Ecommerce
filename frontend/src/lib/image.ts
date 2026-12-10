/**
 * Quiet Luxury Image Optimization Engine
 * Formats original print-quality Cloudinary URLs into dynamic, lightweight preview assets on-the-fly.
 * Bypasses Next.js server limits and leverages Cloudinary global CDN edge caching.
 * Keeps original high-res print files untouched in storage.
 */

export function getOptimizedCloudinaryUrl(url: string | null | undefined, width = 800): string {
  if (!url) {
    return 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=600';
  }
  
  if (!url.includes('cloudinary.com')) {
    return url;
  }
  
  // Verify standard Cloudinary path format
  const searchStr = '/image/upload/';
  const index = url.indexOf(searchStr);
  if (index === -1) {
    return url;
  }
  
  // Insert Cloudinary dynamic transformation parameters (limit width, auto quality, auto format conversion)
  const insertIndex = index + searchStr.length;
  const prefix = url.slice(0, insertIndex);
  const suffix = url.slice(insertIndex);
  
  return `${prefix}c_limit,w_${width},q_auto,f_auto/${suffix}`;
}

export function getCategoryImageUrl(path: string | null | undefined): string {
  if (!path) {
    return 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=600';
  }
  
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1';
  // Extract base URL without the '/api/v1' suffix
  const baseUrl = apiBase.replace('/api/v1', '');
  return `${baseUrl}${path}`;
}
export default getOptimizedCloudinaryUrl;

