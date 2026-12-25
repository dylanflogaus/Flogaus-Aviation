export const SITE_NAME = "Flogaus Aviation";
export const SITE_URL = "https://flogausaviation.com";
export const SOCIAL_IMAGE_URL = `${SITE_URL}/og-image.png`;
export const BUSINESS_EMAIL = "info@flogausaviation.com";
export const BUSINESS_PHONE = "+13023795071";

export type PageMetadata = {
  title: string;
  description: string;
  path: string;
  canonical?: string;
  robots: "index,follow" | "noindex,nofollow";
};

const pageMetadata: Record<string, PageMetadata> = {
  "/": {
    title: "Flight Instructor Near New Garden Flying Field (N57) | Flogaus Aviation",
    description:
      "FAA-certified flight instruction near New Garden Flying Field (N57) in Toughkenamon, PA, serving pilots near Kennett Square and nearby communities.",
    path: "/",
    canonical: SITE_URL,
    robots: "index,follow",
  },
  "/flight-instruction-n57": {
    title: "Flight Instruction Near N57 in Toughkenamon, PA | Flogaus Aviation",
    description:
      "Find structured, safety-first flight instruction near New Garden Flying Field (N57) in Toughkenamon, Pennsylvania, with convenient access for Kennett Square-area pilots.",
    path: "/flight-instruction-n57",
    canonical: `${SITE_URL}/flight-instruction-n57`,
    robots: "index,follow",
  },
  "/about": {
    title: "About Flogaus Aviation | Flight Instructor Near N57",
    description:
      "Learn about Flogaus Aviation's calm, structured approach to flight training near New Garden Flying Field (N57) in Toughkenamon, Pennsylvania.",
    path: "/about",
    canonical: `${SITE_URL}/about`,
    robots: "index,follow",
  },
  "/contact": {
    title: "Contact a Flight Instructor Near N57 | Flogaus Aviation",
    description:
      "Contact Flogaus Aviation for flight instruction near New Garden Flying Field (N57), Toughkenamon, and the nearby Kennett Square area.",
    path: "/contact",
    canonical: `${SITE_URL}/contact`,
    robots: "index,follow",
  },
  "/booking": {
    title: "Book Flight Instruction Near N57 | Flogaus Aviation",
    description:
      "Request a flight instruction session near New Garden Flying Field (N57) using Flogaus Aviation's online scheduling page.",
    path: "/booking",
    canonical: `${SITE_URL}/booking`,
    robots: "index,follow",
  },
  "/login": {
    title: `Sign In | ${SITE_NAME}`,
    description: "Sign in to your private Flogaus Aviation pilot workspace.",
    path: "/login",
    robots: "noindex,nofollow",
  },
  "/signup": {
    title: `Create an Account | ${SITE_NAME}`,
    description: "Create a private Flogaus Aviation pilot workspace.",
    path: "/signup",
    robots: "noindex,nofollow",
  },
  "/forgot-password": {
    title: `Reset Your Password | ${SITE_NAME}`,
    description: "Reset your private Flogaus Aviation pilot workspace password.",
    path: "/forgot-password",
    robots: "noindex,nofollow",
  },
  "/reset-password": {
    title: `Choose a New Password | ${SITE_NAME}`,
    description: "Choose a new password for your Flogaus Aviation pilot workspace.",
    path: "/reset-password",
    robots: "noindex,nofollow",
  },
  "/onboarding": {
    title: `Build Your Pilot Plan | ${SITE_NAME}`,
    description: "Set up your private Flogaus Aviation training profile.",
    path: "/onboarding",
    robots: "noindex,nofollow",
  },
  "/dashboard": {
    title: `Pilot Dashboard | ${SITE_NAME}`,
    description: "View your personalized flight training progress and next action.",
    path: "/dashboard",
    robots: "noindex,nofollow",
  },
  "/dashboard/syllabus": {
    title: `Your Syllabus | ${SITE_NAME}`,
    description: "Review your personalized flight training syllabus.",
    path: "/dashboard/syllabus",
    robots: "noindex,nofollow",
  },
  "/dashboard/flights": {
    title: `Flight Records | ${SITE_NAME}`,
    description: "Review and update your private flight training records.",
    path: "/dashboard/flights",
    robots: "noindex,nofollow",
  },
  "/dashboard/bookings": {
    title: `Book Instruction | ${SITE_NAME}`,
    description: "Book a private flight instruction session with Flogaus Aviation.",
    path: "/dashboard/bookings",
    robots: "noindex,nofollow",
  },
};

const notFoundMetadata: PageMetadata = {
  title: `Page Not Found | ${SITE_NAME}`,
  description: "The requested Flogaus Aviation page could not be found.",
  path: "/404",
  robots: "noindex,nofollow",
};

export function normalizePath(pathname: string): string {
  const pathWithoutQuery = pathname.split(/[?#]/, 1)[0] || "/";
  if (pathWithoutQuery.length > 1 && pathWithoutQuery.endsWith("/")) {
    return pathWithoutQuery.slice(0, -1);
  }
  return pathWithoutQuery;
}

export function getPageMetadata(pathname: string): PageMetadata {
  const path = normalizePath(pathname);
  if (path.startsWith("/dashboard/")) {
    return {
      ...pageMetadata["/dashboard"],
      path,
    };
  }
  return pageMetadata[path] ?? { ...notFoundMetadata, path };
}
