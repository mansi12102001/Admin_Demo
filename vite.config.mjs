import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import path from "node:path";
import { monorepoResolve, tildeAliases, processCwdPolyfill } from "../vite-monorepo-plugin.mjs";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

const tildeImporter = {
  findFileUrl(url) {
    if (url.startsWith("~ubs-framework")) {
      return pathToFileURL(path.resolve(__dirname, "..", "framework", url.slice("~ubs-framework/".length)));
    }
    if (url.startsWith("~ubs-icons")) {
      return pathToFileURL(path.resolve(__dirname, "..", "icons", url.slice("~ubs-icons/".length)));
    }
    if (url.startsWith("~ubs-discussion")) {
      return pathToFileURL(path.resolve(__dirname, "..", "discussion", url.slice("~ubs-discussion/".length)));
    }
    if (url.startsWith("~")) {
      return pathToFileURL(path.resolve(__dirname, "node_modules", url.slice(1)));
    }
    return null;
  },
};

export default defineConfig(({ mode }) => {
  const envDir = fileURLToPath(new URL("..", import.meta.url));
  const env = loadEnv(mode, envDir, "");

  return {
    envDir,
    define: {
      ...Object.fromEntries(
        Object.entries(env).map(([key, val]) => [`process.env.${key}`, JSON.stringify(val)])
      ),
      global: "globalThis",
    },
    base: "/",
    build: {
      outDir: "build",
      sourcemap: true
    },
    plugins: [
      monorepoResolve(__dirname),
      processCwdPolyfill(),
      react(),
    ],
    resolve: {
      dedupe: ["react", "react-dom", "react-router-dom"],
      alias: {
        "ubs-framework": fileURLToPath(new URL("../framework", import.meta.url)),
        "ubs-icons": fileURLToPath(new URL("../icons", import.meta.url)),
        ...tildeAliases(__dirname),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: "modern-compiler",
          silenceDeprecations: ["import"],
          importers: [tildeImporter],
        },
      },
    },
    server: {
      port: parseInt(env.PORT_ADMIN || env.PORT || "3000"),
      host: "0.0.0.0",
    },
    optimizeDeps: {
      include: ["react", "react-dom", "react-redux", "redux", "redux-thunk",
                "react-router-dom", "axios", "socket.io-client", "moment", "crypto-js"],
    },
  };
});
