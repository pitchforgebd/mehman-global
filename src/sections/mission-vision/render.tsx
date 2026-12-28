import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { revealDelay } from "@/lib/reveal-delay";
import { Section } from "@/components/ui/Section";
import type { SectionProps } from "@/sections/render-props";

/**
 * Mission and vision — docs/03 section 3.2 item 7, D-167.
 *
 * Two panels edge to edge, one petrol and one yellow, with the values under
 * them. The block is petrol whatever theme was stored: the pair of panels is
 * the page's one full-width moment and needs the dark around it.
 */
export function MissionVisionSection({ section, headingId }: SectionProps<"mission-vision">) {
  const { data } = section;

  return (
    <Section
      {...envelopeProps(section)}
      theme="inverse"
      spacing="none"
      bleed
      labelledBy={headingId}
    >
      <Container className="pt-[clamp(3.5rem,7.5vw,6.5rem)] pb-[clamp(1.75rem,4vw,3.25rem)]">
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>
      </Container>

      <div className="grid md:grid-cols-2">
        <div className="bg-band-2 py-[clamp(2rem,4.5vw,4rem)] pr-[clamp(1.25rem,4.5vw,4rem)] pl-(--container-inset)">
          <h3 className="text-h3">{data.mission.title}</h3>
          <p className="mt-4 text-[1.16rem] text-paper/90">{data.mission.body}</p>
        </div>
        <div
          data-surface="sun"
          className="bg-sun px-[max(5vw,1.25rem)] py-[clamp(2rem,4.5vw,4rem)] text-ink md:pr-(--container-inset) md:pl-[clamp(1.25rem,4.5vw,4rem)]"
        >
          <h3 className="text-h3">{data.vision.title}</h3>
          <p className="mt-4 text-[1.16rem]">{data.vision.body}</p>
        </div>
      </div>

      {data.values.length > 0 ? (
        <Container className="pt-[clamp(2.5rem,5vw,4rem)] pb-[clamp(3.5rem,7.5vw,6.5rem)]">
          <ul className="feature-columns lg:grid-cols-3">
            {data.values.map((value, index) => (
              <Reveal as="li" key={value.title} delay={revealDelay(index)} distance={10}>
                <Icon
                  name={
                    (value.icon && value.icon in iconRegistry ? value.icon : "check") as IconName
                  }
                  size="xl"
                  decorative
                  className="mb-[1.125rem] feature-icon"
                />
                <h3 className="text-h3">{value.title}</h3>
                {value.text ? <p className="mt-2 text-base text-paper/80">{value.text}</p> : null}
              </Reveal>
            ))}
          </ul>
        </Container>
      ) : null}
    </Section>
  );
}
