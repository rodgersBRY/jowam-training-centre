import { site } from "@/lib/data/site";
import { courses, type Course } from "@/lib/data/courses";
import { courseImages } from "@/lib/data/images";
import { cloudinaryUrl } from "@/lib/utils/cloudinary";
import type { FaqItem } from "@/lib/data/faq";

/** Render a JSON-LD script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Schema is trusted, static content generated on the server.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export const orgId = `${site.url}/#organization`;
const logoUrl = `${site.url}/logo.png`;

/** EducationalOrganization + LocalBusiness — rendered sitewide in the root layout. */
export function organizationSchema(): Record<string, unknown> {
  const phones = site.contact.phones.map((p) => `+${p.raw}`);
  return {
    "@context": "https://schema.org",
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": orgId,
    name: site.name,
    url: site.url,
    logo: logoUrl,
    image: logoUrl,
    email: site.contact.email,
    telephone: phones[0],
    contactPoint: phones.map((telephone) => ({
      "@type": "ContactPoint",
      telephone,
      contactType: "customer service",
      areaServed: "KE",
      availableLanguage: "en",
    })),
    address: {
      "@type": "PostalAddress",
      streetAddress: `${site.address.building}, ${site.address.street}`,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      addressCountry: site.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: site.address.geo.lat,
      longitude: site.address.geo.long,
    },
    openingHoursSpecification: site.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.dayOfWeek,
      opens: h.opens,
      closes: h.closes,
    })),
    areaServed: [
      { "@type": "City", name: "Nairobi" },
      { "@type": "Country", name: "Kenya" },
    ],
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "Trade test centre accreditation",
      recognizedBy: {
        "@type": "GovernmentOrganization",
        name: "National Industrial Training Authority (NITA)",
        url: "https://www.nita.go.ke",
      },
    },
    sameAs: site.social.map((s) => s.href),
  };
}

/** Course schema with a price offer (CONTENT-SEO §8). */
export function courseSchema(course: Course): Record<string, unknown> {
  const url = `${site.url}/courses/${course.slug}`;
  const imageId = courseImages[course.slug];

  const offer = (price: number) => ({
    "@type": "Offer",
    category: "Paid",
    price,
    priceCurrency: "KES",
    availability: "https://schema.org/InStock",
    url,
  });

  const onsiteInstance = {
    "@type": "CourseInstance",
    courseMode: "onsite",
    courseWorkload: course.duration,
    location: {
      "@type": "Place",
      name: site.name,
      address: site.address.full,
    },
  };

  const onlineInstance = {
    "@type": "CourseInstance",
    courseMode: "online",
    courseWorkload: course.duration,
  };

  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.summary,
    url,
    inLanguage: "en-KE",
    ...(imageId
      ? {
          image: cloudinaryUrl(imageId, {
            width: 1200,
            height: 630,
            crop: "fill",
          }),
        }
      : {}),
    ...(course.nitaTrade
      ? {
          educationalCredentialAwarded:
            "NITA Government Trade Test (Grades III, II and I)",
        }
      : {}),
    provider: {
      "@type": "EducationalOrganization",
      "@id": orgId,
      name: site.name,
    },
    offers: course.online
      ? [offer(course.price), offer(course.online.price)]
      : offer(course.price),
    hasCourseInstance: course.online
      ? [onsiteInstance, onlineInstance]
      : onsiteInstance,
  };
}

/** FAQPage schema for the FAQ content. */
export function faqSchema(items: FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.filter((f) => !f.noSchema).map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** BreadcrumbList schema — mirrors the visual Breadcrumbs component. */
export function breadcrumbSchema(
  items: { label: string; href?: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.label,
      ...(item.href ? { item: `${site.url}${item.href}` } : {}),
    })),
  };
}

/** All courses as an ItemList for the courses hub. */
export function coursesListSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: courses.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${site.url}/courses/${c.slug}`,
      name: c.title,
    })),
  };
}
