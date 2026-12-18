import type { MetadataRoute } from "next";
import { site } from "@/lib/data/site";
import { courses } from "@/lib/data/courses";
import { posts } from "@/lib/data/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${site.url}/`,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${site.url}/courses`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${site.url}/blog`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${site.url}/events`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${site.url}/about`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${site.url}/gallery`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${site.url}/contact`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${site.url}/apply-now`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${site.url}/privacy-policy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const courseRoutes: MetadataRoute.Sitemap = courses.map((c) => ({
    url: `${site.url}/courses/${c.slug}`,
    changeFrequency: "monthly",
    priority: 0.9,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${site.url}/blog/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...courseRoutes, ...blogRoutes];
}
