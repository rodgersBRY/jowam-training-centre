import type { Metadata } from "next";
import { site } from "@/lib/data/site";

/**
 * Build per-page metadata with sensible defaults (CONTENT-SEO §8).
 * `path` is the route path used for the canonical URL.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  absoluteTitle,
  ogType = "website",
  publishedTime,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  /** Use `title` verbatim (brand already included). */
  absoluteTitle?: boolean;
  ogType?: "website" | "article";
  publishedTime?: string;
}): Metadata {
  const url = `${site.url}${path}`;
  // An explicit openGraph object hides the file-based image, so point at it.
  const ogImage = image ?? `${site.url}/opengraph-image`;
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  return {
    // Absolute bypasses the layout title template so the site name isn't doubled.
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: ogType,
      ...(publishedTime ? { publishedTime } : {}),
      url,
      siteName: site.name,
      title: fullTitle,
      description,
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
  };
}
