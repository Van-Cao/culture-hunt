import type { NextConfig } from "next";

const palaceModelFiles = [
  "./models/palace-v5.onnx",
  "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
  "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs",
];

const nextConfig: NextConfig = {
  // Permit the local Wi-Fi preview used by phones, including its dev WebSocket.
  allowedDevOrigins: ["192.168.1.107"],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // The Palace YOLO model runs on the WebAssembly ONNX runtime: keep it out of the bundle so it
  // finds its .wasm at run time, and ship the model and that .wasm with the recognition routes.
  serverExternalPackages: ["onnxruntime-web"],
  outputFileTracingIncludes: {
    "/api/palace/recognize": ["./public/images/palace-exterior.webp", "./public/images/palace/*.webp", ...palaceModelFiles],
    "/api/vision": ["./public/images/palace-exterior.webp", "./public/images/palace/*.webp", ...palaceModelFiles],
    "/api/palace/artifact": ["./public/images/stations/tang-ham/m4-may-vo-tuyen-demo.jpg"],
  },
  outputFileTracingExcludes: { "/*": ["./.culture-hunt/**/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
