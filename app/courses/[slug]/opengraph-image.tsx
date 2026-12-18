import { ImageResponse } from "next/og";
import { courses, getCourseBySlug } from "@/lib/data/courses";
import { site } from "@/lib/data/site";

export const alt = "Course at Jowam Coffee Training Centre";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  const title = course?.title ?? site.name;
  const details = course
    ? [
        course.duration,
        ...(course.nitaTrade ? ["NITA certified"] : []),
      ]
    : ["Nairobi"];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#241b15",
        color: "#faf6f0",
        padding: 72,
        borderLeft: "20px solid #ed4523",
      }}
    >
      <div style={{ fontSize: 34, color: "#ed4523", fontWeight: 700 }}>
        {site.name}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 88,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 44, marginTop: 20, color: "#f1e9df" }}>
          in Nairobi
        </div>
      </div>
      <div style={{ display: "flex", gap: 20, fontSize: 32 }}>
        {details.map((d) => (
          <div
            key={d}
            style={{
              display: "flex",
              border: "2px solid #ed4523",
              color: "#ed4523",
              borderRadius: 999,
              padding: "10px 28px",
            }}
          >
            {d}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
