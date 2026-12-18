import { nita, joinList } from "@/lib/data/site";

/**
 * Mission / vision / core values — net-new content authored for the
 * redesign (placeholder copy, flag for client review before launch).
 */
export const about = {
  purpose:
    "Jowam exists to close the gap between a coffee certificate and a coffee career. We saw too many trained baristas who had filled notebooks but had never held their own behind a busy bar — so we built a school where skill is measured in shots pulled, milk textured, and profiles roasted, not pages read. Every course is designed to turn a genuine love of coffee into work that lasts.",
  nitaAccreditation: `NITA has accredited Jowam as a trade test centre for ${nita.trades.join(" and ")}. Our students can sit the Government Trade Test at Grades ${joinList(nita.grades)} without leaving the centre, under centre code ${nita.centreCode}.`,
  practicalLearning:
    "Coffee is a hands-on craft. The best way to understand it is by preparing it, tasting it, refining it and practising again.",
  personalAttention:
    "Learning happens best when questions are welcomed and progress is celebrated. That's why we value supportive trainers and manageable class sizes.",
  opportunities:
    "Whether your goal is employment, entrepreneurship or personal growth, practical skills have the power to open new doors.",
  values: [
    {
      title: "Hands-on first",
      description:
        "We teach on real professional equipment from day one. Theory only goes as far as it takes to get your hands moving.",
    },
    {
      title: "Honest standards",
      description:
        "Transparent pricing, realistic timelines, and a certificate that actually reflects what a graduate can do.",
    },
    {
      title: "Community over competition",
      description:
        "Our instructors and graduates support each other. We'd rather grow the industry than gatekeep it.",
    },
  ],
};
