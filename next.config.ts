import type { NextConfig } from "next";

const apkHeaders = (fileName: string) => [
  {
    key: "Content-Type",
    value: "application/vnd.android.package-archive",
  },
  {
    key: "Content-Disposition",
    value: `attachment; filename="${fileName}"`,
  },
  {
    key: "Cache-Control",
    value: "public, max-age=0, must-revalidate",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/TilOyun.apk",
        headers: apkHeaders("TilOyun.apk"),
      },
      {
        source: "/TilOyun-Offline.apk",
        headers: apkHeaders("TilOyun-Offline.apk"),
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          { key: "Content-Type", value: "application/manifest+json" },
        ],
      },
    ];
  },
};

export default nextConfig;
