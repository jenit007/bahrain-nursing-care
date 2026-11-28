import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function expressApiPlugin() {
  let appPromise = null;

  const handleApiRequest = async (req, res, next) => {
    if (!req.url || !req.url.startsWith("/api")) {
      return next();
    }
    try {
      if (!appPromise) {
        process.env.VITE_EMBEDDED_API = "true";
        appPromise = import("./server/index.js").then((mod) => mod.default);
      }
      const app = await appPromise;
      return app(req, res, next);
    } catch (error) {
      return next(error);
    }
  };

  return {
    name: "noor-express-api",
    configureServer(server) {
      if (!process.env.VITE_BACKEND_PROXY_TARGET) {
        server.middlewares.use(handleApiRequest);
      }
    },
    configurePreviewServer(server) {
      if (!process.env.VITE_BACKEND_PROXY_TARGET) {
        server.middlewares.use(handleApiRequest);
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const supabaseUrl = (
    env.VITE_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_PROJECT_URL ||
    ""
  ).trim();
  const supabaseAnonKey = (
    env.VITE_SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_KEY ||
    ""
  ).trim();

  return {
    plugins: [react(), expressApiPlugin()],
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(supabaseAnonKey),
    },
    build: {
      chunkSizeWarningLimit: 900,
    },
    server: {
      port: 5173,
      ...(process.env.VITE_BACKEND_PROXY_TARGET
        ? {
            proxy: {
              "/api": {
                target: process.env.VITE_BACKEND_PROXY_TARGET,
                changeOrigin: true,
                secure: false,
              },
            },
          }
        : {}),
    },
  };
});
