import { defineConfig, loadEnv } from "vite";
import path from "path";
import fs from "fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const designSystemPackagePath = path.resolve(
    __dirname,
    "node_modules/@solarteq/design-system/package.json"
  );
  const hasInstalledDesignSystem = fs.existsSync(designSystemPackagePath);

  const shouldAnalyze = env.VITE_ANALYZE === "true";

  return {
    plugins: [
      react(),
      tailwindcss(),

      shouldAnalyze &&
        visualizer({
          filename: "dist/stats.html",
          open: true,
          gzipSize: true,
          brotliSize: true,
        }),
    ].filter(Boolean),

    resolve: {
      alias: {
        "@src": path.resolve(__dirname, "src"),
        "@public": path.resolve(__dirname, "public"),
        "@mocks": path.resolve(__dirname, "mock"),
        ...(!hasInstalledDesignSystem
          ? {
              "@solarteq/design-system": path.resolve(
                __dirname,
                "src/shims/design-system"
              ),
            }
          : {}),
      },
      conditions: ["browser", "module", "import", "default"],
    },

    optimizeDeps: {
      exclude: ["msw", "@mswjs/interceptors"],
    },

    esbuild:
      mode === "production" ? { drop: ["console", "debugger"] } : undefined,

    server: {
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8000",
          changeOrigin: true,
        },
      },
    },

    build: {
      // 운영 에러 원본 추적 방지
      sourcemap: false,
      minify: "esbuild",
      rollupOptions: {
        // 외부 모듈 처리 - 빈 배열로 설정하여 모두 내부로 처리
        external: [],
        // 트리셰이킹 옵션
        treeshake: {
          moduleSideEffects: "no-external",
        },
        output: {
          // 출력 JS 최대한 압축
          compact: true,
          manualChunks: id => {
            // Feature chunks
            if (id.includes("/src/features/map")) {
              return "feature-map";
            }

            // Heavy external packages
            if (id.includes("html2canvas")) {
              return "vendor-html2canvas";
            }
            if (id.includes("jspdf")) {
              return "vendor-jspdf";
            }
            if (id.includes("pdf-lib")) {
              return "vendor-pdf-lib";
            }
            if (id.includes("dayjs")) {
              return "vendor-dayjs";
            }

            // State / Network vendors
            if (id.includes("react-query") || id.includes("ky")) {
              return "vendor-network";
            }
            if (id.includes("zustand")) {
              return "vendor-store";
            }

            // Core framework vendors
            if (id.includes("react-router")) {
              return "vendor-router";
            }
            if (id.includes("react-dom")) {
              return "vendor-react-dom";
            }
            if (id.includes("react")) {
              return "vendor-react";
            }

            // Shared libraries
            if (id.includes("i18next")) {
              return "vendor-i18n";
            }

            // Internal packages
            if (id.includes("design-system")) {
              return "vendor-design-system";
            }
          },
        },
      },
    },
  };
});
