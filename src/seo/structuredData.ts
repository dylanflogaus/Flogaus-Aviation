import {
  BUSINESS_EMAIL,
  BUSINESS_PHONE,
  getPageMetadata,
  SITE_NAME,
  SITE_URL,
} from "./metadata";

type StructuredData = Record<string, unknown>;

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

const organizationData: StructuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  email: BUSINESS_EMAIL,
  telephone: BUSINESS_PHONE,
  description: "Structured, safety-first flight instruction near New Garden Flying Field (N57).",
};

const serviceData: StructuredData = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${SITE_URL}/flight-instruction-n57#service`,
  name: "Flight instruction near New Garden Flying Field (N57)",
  serviceType: "Flight instruction",
  provider: {
    "@id": ORGANIZATION_ID,
  },
  areaServed: [
    {
      "@type": "Place",
      name: "New Garden Flying Field (N57)",
    },
    {
      "@type": "Place",
      name: "Toughkenamon, Pennsylvania",
    },
    {
      "@type": "Place",
      name: "Kennett Square area",
    },
  ],
  url: `${SITE_URL}/flight-instruction-n57`,
};

const breadcrumbNames: Record<string, string> = {
  "/about": "About",
  "/contact": "Contact",
  "/booking": "Book instruction",
  "/flight-instruction-n57": "Flight instruction near N57",
};

function breadcrumbData(path: string): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Flogaus Aviation",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: breadcrumbNames[path],
        item: `${SITE_URL}${path}`,
      },
    ],
  };
}

export function getStructuredData(pathname: string): StructuredData[] {
  const metadata = getPageMetadata(pathname);
  if (metadata.robots === "noindex,nofollow") {
    return [];
  }

  const data: StructuredData[] = [organizationData];
  if (metadata.path === "/flight-instruction-n57") {
    data.push(serviceData);
  }
  if (metadata.path !== "/") {
    data.push(breadcrumbData(metadata.path));
  }
  return data;
}
