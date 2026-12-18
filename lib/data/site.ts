/**
 * Canonical site identity — the single source of truth for NAP.
 * Used identically across footer, schema, and metadata (CONTENT-SEO §9).
 */
export const site = {
  name: "Jowam Coffee Training Centre",
  shortName: "Jowam",
  tagline: "Professional Barista & Coffee Roasting Training",
  description:
    "Many people know Kenya for producing some of the world's finest coffee. Fewer know how much skill goes into preparing every great cup. Jowam Coffee Training Centre was founded with one simple goal, to create a place where anyone with an interest in coffee could learn from experienced professionals, gain practical skills, and build confidence for the future.",
  seoDescription:
    "Hands-on barista and coffee roasting courses in Nairobi. Five weeks on professional equipment, at a NITA certified training centre on Loita Street.",
  footerTagline:
    "Jowam Coffee Training Centre was founded with one simple goal. To create a place where anyone with an interest in coffee could learn from experienced professionals, gain practical skills, and build confidence for the future.",
  // Set to the production origin before launch.
  url: "https://jowamtrainingcentre.co.ke",
  developer: {
    name: "Zubariq Ventures",
    whatsapp: "254712413243",
  },

  contact: {
    phones: [
      { display: "+254 722 938 905", raw: "254722938905" },
      { display: "+254 722 762 945", raw: "254722762945" },
      { display: "+254 715 063 117", raw: "254715063117" },
    ],
    whatsapp: "254715063117",
    email: "info@jowamtrainingcentre.co.ke",
  },

  address: {
    building: "Pension Towers, 4th Floor",
    street: "Loita Street",
    locality: "Nairobi",
    region: "Nairobi",
    country: "KE",
    full: "Pension Towers, 4th Floor, Loita Street, Nairobi",
    // Coordinates for Pension Towers, Loita Street.
    geo: { lat: -1.2836815663577816, long: 36.81789515767134 },
    mapEmbed:
      "https://www.google.com/maps?q=Jowam+Training+Centre&output=embed",
  },

  hours: [
    {
      days: "Monday – Friday",
      time: "8:00 AM – 5:00 PM",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:00",
      closes: "17:00",
    },
    {
      days: "Saturday",
      time: "9:00 AM – 1:00 PM",
      dayOfWeek: ["Saturday"],
      opens: "09:00",
      closes: "13:00",
    },
  ],

  social: [
    {
      label: "Instagram",
      href: "https://www.instagram.com/jowam_coffee_training_centre/",
      icon: "instagram" as const,
    },
    {
      label: "TikTok",
      href: "https://www.tiktok.com/@jowam.coffee.trai?is_from_webapp=1&sender_device=pc",
      icon: "tiktok" as const,
    },
    {
      label: "Facebook",
      href: "https://www.facebook.com/JowamCoffeeTrainingCentre/",
      icon: "facebook" as const,
    },
  ],

  nav: [
    { label: "Home", href: "/" },
    { label: "Courses", href: "/courses" },
    { label: "About", href: "/about" },
    { label: "Gallery", href: "/gallery" },
    { label: "Events", href: "/events" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
} as const;

/** NITA trade test accreditation (from NITA's accreditation letter). */
export const nita = {
  fullName: "National Industrial Training Authority",
  centreCode: "1937",
  trades: ["Barista", "Coffee Roasting"],
  grades: ["III", "II", "I"],
  testMonths: ["April", "August", "December"],
  registrationFee: 5000,
} as const;

/** "III, II and I" / "April, August and December" */
export function joinList(items: readonly string[]): string {
  return items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Pre-filled WhatsApp deep link with an optional message. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${site.contact.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
