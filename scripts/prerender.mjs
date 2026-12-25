import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createServer } from "vite";

const root = process.cwd();
const distDirectory = resolve(root, "dist");
const template = await readFile(resolve(distDirectory, "index.html"), "utf8");
// Only public marketing pages are prerendered. Auth and dashboard routes
// require a live session, stay noindex, and are served by the SPA shell.
const publicRoutes = [
  "/",
  "/flight-instruction-n57",
  "/about",
  "/contact",
  "/booking",
];
const routes = publicRoutes;

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeJson(value) {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}

function renderSeoBlock(metadata, structuredData, siteUrl, siteName, imageUrl) {
  const pageUrl = metadata.canonical ?? `${siteUrl}${metadata.path}`;
  const canonical = metadata.canonical
    ? `<link data-seo="canonical" rel="canonical" href="${escapeHtml(metadata.canonical)}" />`
    : "";

  return [
    `<title data-seo="title">${escapeHtml(metadata.title)}</title>`,
    `<meta data-seo="description" name="description" content="${escapeHtml(metadata.description)}" />`,
    `<meta data-seo="robots" name="robots" content="${metadata.robots}" />`,
    canonical,
    `<meta data-seo="og:title" property="og:title" content="${escapeHtml(metadata.title)}" />`,
    `<meta data-seo="og:description" property="og:description" content="${escapeHtml(metadata.description)}" />`,
    '<meta data-seo="og:type" property="og:type" content="website" />',
    `<meta data-seo="og:url" property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<meta data-seo="og:site_name" property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta data-seo="og:image" property="og:image" content="${escapeHtml(imageUrl)}" />`,
    '<meta data-seo="og:image:type" property="og:image:type" content="image/png" />',
    '<meta data-seo="og:image:width" property="og:image:width" content="1200" />',
    '<meta data-seo="og:image:height" property="og:image:height" content="630" />',
    '<meta data-seo="twitter:card" name="twitter:card" content="summary_large_image" />',
    `<meta data-seo="twitter:title" name="twitter:title" content="${escapeHtml(metadata.title)}" />`,
    `<meta data-seo="twitter:description" name="twitter:description" content="${escapeHtml(metadata.description)}" />`,
    `<meta data-seo="twitter:image" name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    `<script data-seo="jsonld" type="application/ld+json">${escapeJson(structuredData)}</script>`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

function renderDocument(templateHtml, body, metadata, structuredData, siteUrl, siteName, imageUrl) {
  const seoBlock = renderSeoBlock(
    metadata,
    structuredData,
    siteUrl,
    siteName,
    imageUrl,
  );
  return templateHtml
    .replace(
      /<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/,
      `<!-- SEO_START -->\n    ${seoBlock}\n    <!-- SEO_END -->`,
    )
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

const vite = await createServer({
  root,
  appType: "custom",
  server: {
    middlewareMode: true,
  },
  logLevel: "error",
});

try {
  const { renderApp } = await vite.ssrLoadModule("/src/entry-server.tsx");
  const { getPageMetadata, SITE_NAME, SITE_URL, SOCIAL_IMAGE_URL } =
    await vite.ssrLoadModule("/src/seo/metadata.ts");
  const { getStructuredData } = await vite.ssrLoadModule(
    "/src/seo/structuredData.ts",
  );

  for (const route of routes) {
    const metadata = getPageMetadata(route);
    const html = renderDocument(
      template,
      renderApp(route),
      metadata,
      getStructuredData(route),
      SITE_URL,
      SITE_NAME,
      SOCIAL_IMAGE_URL,
    );
    const outputDirectory =
      route === "/" ? distDirectory : resolve(distDirectory, route.slice(1));
    const outputPath = resolve(outputDirectory, "index.html");
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, html);
  }

  const privateShellRoute = "/dashboard";
  const privateShellMetadata = getPageMetadata(privateShellRoute);
  const privateShellHtml = renderDocument(
    template,
    renderApp(privateShellRoute),
    privateShellMetadata,
    getStructuredData(privateShellRoute),
    SITE_URL,
    SITE_NAME,
    SOCIAL_IMAGE_URL,
  );
  await mkdir(resolve(distDirectory, "private"), { recursive: true });
  await writeFile(resolve(distDirectory, "private/index.html"), privateShellHtml);

  const notFoundMetadata = getPageMetadata("/not-found");
  const notFoundHtml = renderDocument(
    template,
    renderApp("/not-found"),
    notFoundMetadata,
    getStructuredData("/not-found"),
    SITE_URL,
    SITE_NAME,
    SOCIAL_IMAGE_URL,
  );
  await writeFile(resolve(distDirectory, "404.html"), notFoundHtml);
} finally {
  await vite.close();
}
