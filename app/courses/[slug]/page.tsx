import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { courses, getCourseBySlug } from "@/lib/data/courses";
import { courseImages } from "@/lib/data/images";
import { faqs } from "@/lib/data/faq";
import { testimonials } from "@/lib/data/testimonials";
import { site } from "@/lib/data/site";
import { pageMetadata } from "@/lib/utils/metadata";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Card } from "@/components/ui/Card";
import { SyllabusTimeline } from "@/components/interactive/SyllabusTimeline";
import { WhatsAppButton } from "@/components/interactive/WhatsAppButton";
import { FaqAccordion } from "@/components/interactive/FaqAccordion";
import { Reveal } from "@/components/interactive/Reveal";
import { JsonLd, courseSchema, faqSchema } from "@/components/seo/JsonLd";
import { CourseHero } from "@/components/sections/course/CourseHero";
import { CoursePricing } from "@/components/sections/course/CoursePricing";
import { CourseSidebar } from "@/components/sections/course/CourseSidebar";
import { RequirementsSection } from "@/components/sections/course/RequirementsSection";
import { NitaCard } from "@/components/sections/course/NitaCard";
import { NitaTradeTest } from "@/components/sections/course/NitaTradeTest";
import { RelatedCourses } from "@/components/sections/course/RelatedCourses";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) return {};
  return pageMetadata({
    title: course.seoTitle ?? course.title,
    description: course.seoDescription ?? course.summary,
    path: `/courses/${course.slug}`,
    absoluteTitle: Boolean(course.seoTitle),
    image: `${site.url}/courses/${course.slug}/opengraph-image`,
  });
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) notFound();

  const imageId = courseImages[course.slug] ?? courseImages[courses[0].slug];
  const courseTestimonials = testimonials.filter(
    (t) => t.course === course.title,
  );
  const shown = courseTestimonials.length ? courseTestimonials : testimonials;
  const scopedFaqs = faqs.filter((f) =>
    ["cost", "schedule", "certificate"].includes(f.scope ?? ""),
  );

  return (
    <>
      <JsonLd data={courseSchema(course)} />

      <CourseHero course={course} imagePublicId={imageId} />

      <section className="section-y bg-paper">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:items-start">
            {/* Main content column */}
            <div className="space-y-16">
              {course.nitaTrade && <NitaCard className="lg:hidden" />}

              {/* Course summary */}
              <Reveal>
                <SectionHeading eyebrow="Overview" title="Course summary" />
                <p className="mt-4 measure text-brand-brown leading-relaxed">
                  {course.summary}
                </p>
              </Reveal>

              <Reveal>
                <RequirementsSection course={course} />
              </Reveal>

              {/* Curriculum */}
              <Reveal>
                <SectionHeading
                  eyebrow="Curriculum"
                  title={`Your ${course.weeks}-week syllabus`}
                  lead="Tap any week to see exactly what you'll cover. This is the depth behind the price."
                />
                <div className="mt-12">
                  <SyllabusTimeline weeks={course.syllabus} />
                </div>
              </Reveal>

              {/* Outcomes + careers */}
              <Reveal className="grid gap-12 md:grid-cols-2">
                <div>
                  <SectionHeading
                    eyebrow="What you'll be able to do"
                    title="Skills you leave with"
                  />
                  <ul className="mt-6 space-y-3">
                    {course.outcomes.map((o) => (
                      <li key={o} className="flex gap-3 text-brand-brown">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange"
                          aria-hidden="true"
                        />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <SectionHeading eyebrow="Where it leads" title="Career outcomes" />
                  <ul className="mt-6 space-y-3">
                    {course.careerOutcomes.map((o) => (
                      <li key={o} className="flex gap-3 text-brand-brown">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange"
                          aria-hidden="true"
                        />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              {/* Course Fee */}
              <div id="pricing" data-pricing-section className="scroll-mt-16">
                <Reveal>
                  <CoursePricing course={course} />
                  <div className="mt-4 rounded-card border border-line bg-roast/[0.03] p-4 text-small text-brand-brown">
                    <strong className="text-roast">Note:</strong> Course fees
                    can be paid in full or split into 2–3 installments if the
                    whole amount isn&rsquo;t available up front.
                  </div>
                </Reveal>
              </div>
            </div>

            {/* Sticky sidebar */}
            <CourseSidebar course={course} />
          </div>
        </Container>
      </section>

      <NitaTradeTest course={course} />

      <RelatedCourses current={course} />

      {/* Testimonials */}
      <section className="section-y bg-paper">
        <Container>
          <Reveal>
            <SectionHeading eyebrow="Graduates" title="From our classes" />
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {shown.slice(0, 3).map((t, i) => (
              <Reveal key={t.name} delay={i * 80} className="h-full">
                <Card className="h-full p-6">
                <p className="text-brand-brown">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-4 font-semibold text-roast">{t.name}</p>
                  <p className="text-[0.85rem] text-brand-brown/70">
                    {t.course} · {t.workplace}
                  </p>
                </Card>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section className="section-y bg-paper">
        <Container className="max-w-205">
          <Reveal>
            <SectionHeading eyebrow="Questions" title="Course FAQs" />
          </Reveal>
          <Reveal className="mt-8">
            <FaqAccordion items={scopedFaqs} />
          </Reveal>
          <JsonLd data={faqSchema(scopedFaqs)} />
        </Container>
      </section>

      <WhatsAppButton
        message={course.whatsappMessage}
        label="Ask about this course"
      />
    </>
  );
}
