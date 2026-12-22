// https://nuxt.com/docs/api/configuration/nuxt-config
import { existsSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createFilter } from "vite";

const recordsEnabled = process.env.RECORDS_ENABLED === "true";
const mirrorBuild = process.env.MIRROR_BUILD === "true";
const recordsRoutes = ["/records", "/download", "/insights"];
const recordsSources = [
  "app/components/records/**",
  "app/pages/records/**",
  "app/pages/records.vue",
  "app/pages/download.vue",
  "app/pages/insights/**",
  "app/pages/insights.vue",
  "app/assets/data/records-extras/**",
  "app/records-pages/**",
  "app/composables/useCompanyRecords.ts",
  "app/composables/useRecordsTip.ts",
  "app/utils/recordsLabour.ts",
  "app/utils/recordsOsh.ts",
  "app/utils/recordsJud.ts",
];

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outsideRecords = createFilter(/\.vue$/, recordsSources, {
  resolve: repoDir,
});
const recordsDataEnv = process.env.RECORDS_DATA_DIR;
const recordsDataDir = recordsDataEnv
  ? resolve(recordsDataEnv)
  : join(repoDir, "app/assets/data/records-placeholder");
if (recordsDataEnv) {
  const fromRepo = relative(repoDir, recordsDataDir);
  if (!isAbsolute(fromRepo) && fromRepo.split(sep)[0] !== "..") {
    throw new Error(
      `RECORDS_DATA_DIR must point outside the repository so records data cannot be committed: ${recordsDataDir}`,
    );
  }
  if (!existsSync(join(recordsDataDir, "summary.json"))) {
    throw new Error(`RECORDS_DATA_DIR has no summary.json: ${recordsDataDir}`);
  }
}

export default defineNuxtConfig({
  modules: [
    "@nuxt/content",
    "@nuxt/test-utils",
    "@nuxt/scripts",
    "@nuxt/image",
    "@nuxt/eslint",
    "@nuxt/ui",
  ],
  ssr: !mirrorBuild,
  css: ["~/assets/css/main.css"],
  alias: {
    "#records-data": recordsDataDir,
  },
  icon: {
    clientBundle: {
      scan: recordsEnabled || {
        globExclude: [
          "node_modules",
          "dist",
          "build",
          "coverage",
          "test",
          "tests",
          ".*",
          ...recordsSources,
        ],
      },
    },
  },
  fonts: {
    families: [{ name: "Noto Sans TC", provider: "none" }],
    assets: { prefix: mirrorBuild ? "/fonts" : "/_fonts" },
  },
  app: {
    buildAssetsDir: mirrorBuild ? "/nuxt/" : "/_nuxt/",
    head: {
      htmlAttrs: { lang: "zh-TW" },
      link: [
        {
          rel: "preconnect",
          href: "https://fonts.googleapis.com",
        },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossorigin: "",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
        },
      ],
    },
  },
  devtools: { enabled: true },
  future: {
    compatibilityVersion: 4,
  },
  experimental: {
    defaults: {
      nuxtLink: { trailingSlash: "append" },
    },
  },
  typescript: {
    typeCheck: true,
  },
  colorMode: {
    preference: "light",
    fallback: "light",
  },
  compatibilityDate: "2024-04-03",
  nitro: {
    preset: "static",
    ...(recordsEnabled && { prerender: { ignore: ["/downloads"] } }),
  },
  vite: {
    define: {
      __RECORDS_ENABLED__: JSON.stringify(recordsEnabled),
      __MIRROR_BUILD__: JSON.stringify(mirrorBuild),
    },
    ...(recordsDataEnv && { server: { fs: { allow: [recordsDataDir] } } }),
    plugins: recordsEnabled
      ? []
      : [
          {
            name: "strip-records-tags",
            enforce: "pre",
            transform(code, id) {
              if (outsideRecords(id))
                return {
                  code: code.replace(
                    /^[ \t]*<Records\w*\b[^<>\n]*\/>[ \t]*\r?\n/gm,
                    "",
                  ),
                  map: null,
                };
            },
          },
        ],
  },
  hooks: {
    "pages:extend"(pages) {
      if (recordsEnabled) {
        pages.push({
          name: "company-records",
          path: "/companies/:slug()/records/:tab?",
          file: join(repoDir, "app/records-pages/company-records.vue"),
        });
        return;
      }
      const kept = pages.filter(
        (page) =>
          !recordsRoutes.some(
            (route) => page.path === route || page.path.startsWith(`${route}/`),
          ),
      );
      pages.splice(0, pages.length, ...kept);
    },
    "pages:routerOptions"({ files }) {
      if (mirrorBuild)
        files.push({
          path: fileURLToPath(
            new URL("./app/router.mirror.ts", import.meta.url),
          ),
        });
    },
    "prerender:routes"({ routes }) {
      const add = routes.add.bind(routes);
      routes.add = (route) =>
        add(/^(?:\/[^/.]+)+$/.test(route) ? `${route}/` : route);
    },
  },
  srcDir: "app/",
});
