export default {
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/details/:file*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};
