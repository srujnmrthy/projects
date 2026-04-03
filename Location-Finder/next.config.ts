import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable image optimization
  images: {
    unoptimized: false,
  },
  
  transpilePackages: ['react-plotly.js', 'plotly.js'],
  
  webpack: (config) => {
    // Add resolve fallback for node modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      stream: false,
      string_decoder: false,
      fs: false,
      path: false,
      crypto: false,
    };
    
    return config;
  },
};

export default nextConfig;