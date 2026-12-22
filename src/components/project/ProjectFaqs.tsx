import Reveal from "@/components/motion/Reveal";
import SplitReveal from "@/components/motion/SplitReveal";
import type { Faq } from "@/lib/projects";

/* Buyer FAQs on a project page. Uses native <details> so every answer is in the
   server-rendered HTML (readable by Google and AI crawlers) with no client JS. */
export default function ProjectFaqs({ faqs }: { faqs: Faq[] }) {
  if (!faqs.length) return null;
  return (
    <section
      id="faqs"
      className="theme-light scroll-mt-44 border-t border-[color:var(--line)] px-4 py-10 sm:px-6 sm:py-[50px] lg:px-10 lg:py-[100px]"
    >
      <div className="mx-auto grid max-w-[1400px] grid-cols-12 gap-y-8 lg:gap-16">
        <div className="col-span-12 lg:col-span-4">
          <SplitReveal as="h2" className="font-display h-section">
            Frequently
          </SplitReveal>
          <SplitReveal as="h2" delay={0.1} className="font-display h-section text-[color:var(--accent)]">
            Asked.
          </SplitReveal>
        </div>
        <div className="col-span-12 lg:col-span-8">
          <ul className="flex flex-col">
            {faqs.map((f, i) => (
              <Reveal as="li" key={f.question} delay={(i % 5) * 0.05} className="border-t border-[color:var(--line)] last:border-b">
                <details className="group py-6">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display-alt text-lg leading-snug lg:text-xl [&::-webkit-details-marker]:hidden">
                    <span>{f.question}</span>
                    <span
                      aria-hidden
                      className="mt-1 shrink-0 text-[color:var(--accent)] transition-transform duration-300 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-[color:var(--muted)]">{f.answer}</p>
                </details>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
