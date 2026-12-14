// Figma: https://www.figma.com/design/fKzA9Z3TJHMEL93WM31azx/Customer-Side---Final-Dev?node-id=2438-22262
// Note: every caption literally reads "7 Memebrs in Product Team" (typo
// and all) in the Figma file, regardless of the card's own team name —
// not something introduced while implementing this. The four photos are
// real office/team stock photos now (no blob-mask illustration anymore —
// the design itself was updated since this section was first built).

type TeamCard = {
  name: string;
  memberCount: number;
  image: string;
};

const TEAMS: TeamCard[] = [
  { name: "Product Team", memberCount: 7, image: "/images/customer/about-us-team-1.png" },
  { name: "Business Team", memberCount: 7, image: "/images/customer/about-us-team-2.png" },
  { name: "Sales Team", memberCount: 7, image: "/images/customer/about-us-team-3.png" },
  { name: "EM Team", memberCount: 7, image: "/images/customer/about-us-team-4.png" },
];

export default function MeetTeamSection() {
  return (
    <section className="w-full bg-white px-4 py-10 sm:px-6 lg:px-16 sm:py-16">
      <div className="mx-auto flex max-w-[1312px] flex-col gap-2 sm:gap-4">
        <p className="font-figtree text-[12px] leading-[18px] font-semibold text-[#EA1D3B] uppercase sm:text-[16px] [text-shadow:0_0_4px_rgba(0,0,0,0.1)]">
          The People Behind Eventory
        </p>
        <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#030303] sm:text-[36px] sm:leading-[1.1] sm:tracking-[-0.72px]">
          Meet Our Team
        </h2>

        <div className="mt-4 grid grid-cols-2 items-start gap-x-3 gap-y-6 sm:mt-6 sm:flex sm:flex-wrap sm:gap-5">
          {TEAMS.map((team) => (
            <div key={team.name} className="flex min-w-0 flex-col items-center gap-2 text-center sm:min-w-[260px] sm:flex-1 sm:gap-3">
              <img
                loading="lazy"
                decoding="async"
                src={team.image}
                alt=""
                className="aspect-[173/200] w-full rounded-2xl sm:aspect-[313/363] sm:rounded-[20px] object-cover"
              />
              <div className="flex flex-col gap-0.5 sm:gap-1">
                <p className="font-figtree text-[16px] leading-6 font-semibold tracking-[-0.32px] text-[#EA1D3B] sm:text-[24px] sm:leading-[1.1] sm:tracking-[-0.48px]">
                  {team.name}
                </p>
                <p className="font-figtree text-[12px] leading-[18px] font-medium tracking-[-0.12px] text-[#1E0306] sm:text-[16px] sm:leading-[1.5] sm:tracking-[-0.16px]">
                  {team.memberCount} Members in {team.name}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
