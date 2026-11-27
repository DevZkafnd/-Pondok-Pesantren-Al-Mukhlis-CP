/**
 * No-Cache Middleware untuk Development
 * 
 * Disable browser caching untuk admin panel di development mode
 * agar tidak ada masalah dengan cached JavaScript files
 */

export default (config: any, { strapi }: any) => {
  return async (ctx: any, next: any) => {
    await next();
    
    // Only apply in development
    if (strapi.config.environment === 'development') {
      // Disable caching untuk semua response
      ctx.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
      ctx.set('Pragma', 'no-cache');
      ctx.set('Expires', '0');
      ctx.set('Surrogate-Control', 'no-store');
      
      // Tambahkan ETag yang selalu berbeda untuk force reload
      ctx.set('ETag', `"${Date.now()}-${Math.random()}"`);
    }
  };
};
