import { Container } from "@/components/ui/Container";
import { GradeLadder } from "@/components/ui/GradeLadder";
import { BadgeCheckIcon } from "@/components/ui/icons";
import { formatPrice, type Course } from "@/lib/data/courses";
import { nita, joinList } from "@/lib/data/site";

/** Full-bleed certificate-style band. Only for NITA-covered courses. */
export function NitaTradeTest({ course }: { course: Course }) {
  if (!course.nitaTrade) return null;

  const steps = [
    {
      title: "Book",
      body: `Quote our centre code, ${nita.centreCode}, on your NITA booking form.`,
    },
    {
      title: "Pay",
      body: `Registration is ${formatPrice(nita.registrationFee)}, separate from the course fee.`,
    },
    {
      title: "Sit the test",
      body: `Tests run in ${joinList(nita.testMonths)} at the centre.`,
    },
  ];

  return (
    <section
      id="nita-trade-test"
      className="section-y scroll-mt-16 bg-roast text-roast-text"
    >
      <Container>
        <div className="rounded-card border border-brand-orange/60 p-6 md:p-10">
          <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="flex items-center gap-2 text-small font-semibold uppercase tracking-widest text-brand-orange">
                <BadgeCheckIcon size={18} /> Accreditation
              </p>
              <h2 className="mt-3 font-display text-h2 font-extrabold text-paper">
                NITA Trade Test
              </h2>
              <p className="mt-4 measure leading-relaxed">
                Sit the Government Trade Test in {course.nitaTrade} right here
                at Jowam.
              </p>
            </div>
            <GradeLadder size="lg" />
          </div>

          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-roast-text/20 pt-4">
                <span className="font-display text-h3 font-extrabold text-brand-orange">
                  {i + 1}
                </span>
                <h3 className="mt-1 font-display text-h3 font-bold text-paper">
                  {s.title}
                </h3>
                <p className="mt-2 text-small leading-relaxed">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
