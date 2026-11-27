/**
 * preview router.
 *
 * Endpoint khusus PRATINJAU draft. Dilindungi oleh PREVIEW_SECRET (query `secret`),
 * jadi tidak boleh dipakai oleh situs publik.
 */

export default {
  routes: [
    {
      method: 'GET',
      path: '/preview/:uid/:documentId',
      handler: 'preview.findOne',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
