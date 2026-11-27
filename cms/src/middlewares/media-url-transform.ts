/**
 * Media URL Transform Middleware
 * 
 * Mengubah URL media relatif menjadi URL publik R2 hanya saat provider R2 aktif.
 */

export default (config: any, { strapi }: any) => {
  return async (ctx: any, next: any) => {
    await next();
    
    // Hanya proses response JSON dari API
    if (!ctx.url.startsWith('/api/') || !ctx.body) {
      return;
    }

    if (process.env.UPLOAD_PROVIDER !== 'aws-s3') {
      return;
    }

    const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL || '';
    
    if (!R2_PUBLIC_URL) {
      return;
    }

    // Helper function untuk transform URL media
    const transformMediaUrl = (url: string): string => {
      if (!url) return url;
      
      // Jika sudah full URL, return as-is
      if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
      }
      
      // Jika path relatif (mulai dengan / atau tidak), tambahkan R2 base URL
      const cleanPath = url.startsWith('/') ? url.slice(1) : url;
      return `${R2_PUBLIC_URL}/${cleanPath}`;
    };

    // Recursive function untuk transform semua URL media di object/array
    const transformObject = (obj: any): any => {
      if (!obj || typeof obj !== 'object') {
        return obj;
      }

      if (Array.isArray(obj)) {
        return obj.map(transformObject);
      }

      const transformed: any = {};
      
      for (const [key, value] of Object.entries(obj)) {
        // Transform URL field di media objects
        if (key === 'url' && typeof value === 'string') {
          transformed[key] = transformMediaUrl(value);
        }
        // Transform nested objects
        else if (value && typeof value === 'object') {
          transformed[key] = transformObject(value);
        }
        // Copy other values as-is
        else {
          transformed[key] = value;
        }
      }
      
      return transformed;
    };

    // Transform response body
    try {
      ctx.body = transformObject(ctx.body);
    } catch (error) {
      strapi.log.error('Error transforming media URLs:', error);
    }
  };
};
