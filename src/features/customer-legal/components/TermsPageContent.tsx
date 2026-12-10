import { TERMS_PART_1, type TermsSection } from "../data/termsPart1";
import { TERMS_PART_2 } from "../data/termsPart2";
import { BODY, PolicySubheading } from "./PolicyBlocks";

/** Terms of use copy and layout from Figma 4316:94283 (laptop) / 4316:94401 (mobile). */
const SECTIONS: TermsSection[] = [...TERMS_PART_1, ...TERMS_PART_2];

const slugOf = (title: string) => `terms-${title.split(".")[0]}`;

function Paragraphs({ paras }: { paras: string[] }) {
  const out: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (!bullets.length) return;
    out.push(
      <ul key={`ul-${out.length}`} className={`${BODY} flex list-disc flex-col gap-1 pl-6`}>
        {bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  paras.forEach((p, i) => {
    if (p.startsWith("• ")) {
      bullets.push(p.slice(2));
      return;
    }
    flush();
    if (p.startsWith("## ")) {
      out.push(<PolicySubheading key={i}>{p.slice(3)}</PolicySubheading>);
    } else {
      out.push(
        <p key={i} className={BODY}>
          {p}
        </p>,
      );
    }
  });
  flush();
  return <>{out}</>;
}

export default function TermsPageContent() {
  return (
    <div className="bg-white">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 pt-6 pb-16 md:gap-10 md:pt-10 md:pb-20">
        <header className="mx-auto flex w-full max-w-[960px] flex-col items-center gap-4 text-center">
          <div className="flex flex-col gap-1">
            <h1 className="font-figtree text-[28px] leading-9 font-semibold tracking-[-0.56px] text-[#030303] md:text-[48px] md:leading-[54px] md:tracking-[-0.96px]">
              AGREEMENT TO OUR LEGAL TERMS
            </h1>
            <p className="font-figtree text-[14px] leading-5 tracking-[-0.28px] text-[#636363]">
              <strong className="font-bold">Last updated: </strong>November 25, 2024
            </p>
          </div>
          <div className={`${BODY} flex flex-col gap-4 text-left text-[#636363]`}>
            <p>
              We are EVENTORY TECH SOLUTIONS PRIVATE LIMITED, doing business as Eventory (&apos;Company&apos;, &apos;we&apos;, &apos;us&apos;, or &apos;our&apos;), a company
              registered in India at 13 D, Atmaram House, 1-Tolstoy Marg, Connaught Place, New Delhi, Delhi 110001.
            </p>
            <p>
              We operate the website https://eventory.in (the &apos;Site&apos;), the mobile application Eventory Business (the &apos;App&apos;), as well as any other related
              products and services that refer or link to these legal terms (the &apos;Legal Terms&apos;) (collectively, the &apos;Services&apos;).
            </p>
            <p>
              Eventory is a comprehensive online platform that revolutionises the way events are planned and managed. Whether you&apos;re organising a wedding,
              corporate event, birthday party, or any special occasion, Eventory serves as your one-stop solution for all your event planning needs. Our
              platform connects event organizers with a diverse network of top-rated vendors, including venues, caterers, decorators, photographers,
              entertainers, and more. Eventory offers a seamless and user-friendly experience, allowing users to browse, compare, and book services that
              perfectly match their event requirements. With a focus on customisation, we provide tailored packages that cater to various themes, budgets,
              and preferences. Our platform not only simplifies the event planning process but also enhances it by offering expert recommendations, ensuring
              that every detail is meticulously planned and executed. In addition to vendor management, Eventory empowers vendors by giving them a dedicated
              space to showcase their services, reach a wider audience, and grow their business. With advanced features such as real-time booking management,
              customer reviews, and analytics, Eventory is designed to make event planning stress-free, efficient, and enjoyable for both organizers and
              vendors alike.
            </p>
            <p>
              You can contact us by phone at (+91)8800725840, email at support@eventory.in, or by mail to 13 D, Atmaram House, 1-Tolstoy Marg, Connaught Place,
              New Delhi, Delhi 110001, India.
            </p>
            <p>
              These Legal Terms constitute a legally binding agreement made between you, whether personally or on behalf of an entity (&apos;you&apos;), and EVENTORY
              TECH SOLUTIONS PRIVATE LIMITED, concerning your access to and use of the Services. You agree that by accessing the Services, you have read,
              understood, and agreed to be bound by all of these Legal Terms. IF YOU DO NOT AGREE WITH ALL OF THESE LEGAL TERMS, THEN YOU ARE EXPRESSLY
              PROHIBITED FROM USING THE SERVICES AND YOU MUST DISCONTINUE USE IMMEDIATELY.
            </p>
            <p>
              We will provide you with prior notice of any scheduled changes to the Services you are using. Changes to Legal Terms will become effective two
              (2) days after the notice is given, except if the changes apply to new functionality, and bug fixes, in which case the changes will be
              effective immediately. By continuing to use the Services after the effective date of any changes, you agree to be bound by the modified terms.
              If you disagree with such changes, you may terminate Services as per the section &apos;TERM AND TERMINATION&apos;.
            </p>
            <p>
              The Services are intended for users who are at least 13 years of age. All users who are minors in the jurisdiction in which they reside
              (generally under the age of 18) must have the permission of, and be directly supervised by, their parent or guardian to use the Services. If
              you are a minor, you must have your parent or guardian read and agree to these Legal Terms prior to you using the Services.
            </p>
            <p>We recommend that you print a copy of these Legal Terms for your records.</p>
          </div>
        </header>

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
          <nav aria-label="Table of contents" className="flex flex-col gap-4 lg:w-[324px] lg:shrink-0">
            <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#1e0306]">TABLE OF CONTENTS</h2>
            <ol className={`${BODY} flex flex-col text-[#636363]`}>
              {SECTIONS.map((s) => (
                <li key={s.title}>
                  <a href={`#${slugOf(s.title)}`} className="hover:text-[#030303] hover:underline">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="flex min-w-0 flex-1 flex-col gap-10">
            {SECTIONS.map((s) => (
              <section key={s.title} id={slugOf(s.title)} className="flex scroll-mt-24 flex-col gap-4">
                <h2 className="font-figtree text-[24px] leading-8 font-semibold tracking-[-0.48px] text-[#1e0306]">{s.title}</h2>
                <Paragraphs paras={s.paras} />
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  );
}
