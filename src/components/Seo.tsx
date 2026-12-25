import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  getPageMetadata,
  SOCIAL_IMAGE_URL,
  SITE_NAME,
  SITE_URL,
} from "../seo/metadata";
import { getStructuredData } from "../seo/structuredData";

function setMeta(name: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[data-seo="${name}"]`,
  );
  if (!element) {
    element = document.createElement("meta");
    element.dataset.seo = name;
    document.head.appendChild(element);
  }
  for (const [attribute, value] of Object.entries(attributes)) {
    element.setAttribute(attribute, value);
  }
}

function setCanonical(url: string | undefined) {
  const existing = document.head.querySelector<HTMLLinkElement>(
    'link[data-seo="canonical"]',
  );
  if (!url) {
    existing?.remove();
    return;
  }

  const link = existing ?? document.createElement("link");
  link.dataset.seo = "canonical";
  link.rel = "canonical";
  link.href = url;
  if (!existing) {
    document.head.appendChild(link);
  }
}

function setStructuredData(data: unknown[]) {
  let script = document.head.querySelector<HTMLScriptElement>(
    'script[data-seo="jsonld"]',
  );
  if (!script) {
    script = document.createElement("script");
    script.dataset.seo = "jsonld";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const metadata = getPageMetadata(pathname);
    const pageUrl = metadata.canonical ?? `${SITE_URL}${metadata.path}`;

    document.title = metadata.title;
    setMeta("description", {
      name: "description",
      content: metadata.description,
    });
    setMeta("robots", {
      name: "robots",
      content: metadata.robots,
    });
    setMeta("og:title", {
      property: "og:title",
      content: metadata.title,
    });
    setMeta("og:description", {
      property: "og:description",
      content: metadata.description,
    });
    setMeta("og:type", {
      property: "og:type",
      content: "website",
    });
    setMeta("og:url", {
      property: "og:url",
      content: pageUrl,
    });
    setMeta("og:site_name", {
      property: "og:site_name",
      content: SITE_NAME,
    });
    setMeta("og:image", {
      property: "og:image",
      content: SOCIAL_IMAGE_URL,
    });
    setMeta("og:image:type", {
      property: "og:image:type",
      content: "image/png",
    });
    setMeta("og:image:width", {
      property: "og:image:width",
      content: "1200",
    });
    setMeta("og:image:height", {
      property: "og:image:height",
      content: "630",
    });
    setMeta("twitter:card", {
      name: "twitter:card",
      content: "summary_large_image",
    });
    setMeta("twitter:title", {
      name: "twitter:title",
      content: metadata.title,
    });
    setMeta("twitter:description", {
      name: "twitter:description",
      content: metadata.description,
    });
    setMeta("twitter:image", {
      name: "twitter:image",
      content: SOCIAL_IMAGE_URL,
    });
    setCanonical(metadata.canonical);
    setStructuredData(getStructuredData(pathname));
  }, [pathname]);

  return null;
}
