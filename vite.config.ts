import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

const base = process.env.GITHUB_PAGES === "true" ? "/carten/" : "/";

export default defineConfig({
  plugins: [preact()],
  base,
});