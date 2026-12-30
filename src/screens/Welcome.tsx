import { GuidePage, Section } from '../components/GuidePage';
import type { PageProps } from './chapters';

/** The first stop on the road: what the course is, and where to play. */
export function Welcome({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Welcome" next={next} onLeave={onLeave}>
      <Section title="Welcome to Tanyao!">
        <p>In this interactive training program you'll learn the basics of <strong>riichi mahjong</strong>, the Japanese version of a popular tile-based hand-building game.</p>
        <p>Unlike many other means of learning mahjong, in Tanyao you will go through three intermediate versions of the game (baby/junior/family mahjong) that have fewer rules, but still teach you the core skills you need to succeed in the full riichi ruleset.</p>
        <p>There are many interactive elements in this app: memorisation drills, hand calculation trainer, as well as the core gameplay loop: hand builder trainers which let you practise the core flow of drawing and discarding tiles at your own pace.</p>
      </Section>

      <Section title="Where to play">
        <p>In Tanyao, you will learn all that you need to play mahjong with a physical set of tiles. For that, you need a set of Japanese mahjong tiles, as well as three other players to compete against.</p>
        <p>There are also <a href="https://riichi.wiki/index.php?title=Playing_online">many clients</a> available online, and riichi mahjong mini-games are also present in some single-player video games.</p>
      </Section>

      <Section title='What is "tanyao"?'>
        <p>
          The name of this course comes from the Japanese name for the "All Simples" yaku: tanyao. You will learn more about yaku in the next section.
        </p>
      </Section>
    </GuidePage>
  );
}
