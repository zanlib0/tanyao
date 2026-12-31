import { Caption } from '../components/Caption';
import { GuidePage, Section, Tiles } from '../components/GuidePage';
import { YakuList } from '../components/YakuList';
import { COMPLETE_HAND, BASIC_GROUPS, getLevel, SUITS, tileName, TURN } from '../rules';
import { Tile } from '../tiles/Tile';
import type { PageProps } from './chapters';

const baby = getLevel('baby');

/** What a newcomer needs before a first hand. Something to read, in one page. */
export function Basics({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Basics" next={next} onLeave={onLeave}>
      <figure className="basics__quote">
        <blockquote>"It's basically just go fish with more rules."</blockquote>
        <figcaption>Northernlion</figcaption>
      </figure>
      <Section title="Three suits">
        <p>There are three numbered suits in mahjong. Each suit has tiles from 1 to 9.</p>
        <ul className="basics__suits">
          {SUITS.map(({ name, tiles }) => (
            <li key={name}>
              <span>{name}</span>
              <Tiles notation={tiles} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Groups and pairs">
        <ul className="basics__groups">
          {BASIC_GROUPS.map(({ name, tiles, meaning }) => (
            <li key={name}>
              <Tiles notation={tiles} />
              <span>
                {name}
                <Caption>{meaning}</Caption>
              </span>
            </li>
          ))}
        </ul>
        <p>Sequences and triplets are both groups.</p>
      </Section>

      <Section title="The goal of mahjong">
        <p>The first player to complete a hand wins. In baby mahjong, that is three groups and a pair.</p>
        <ul className="basics__hand">
          {COMPLETE_HAND.map(({ name, tiles }, index) => (
            <li key={index}>
              <Tiles notation={tiles} />
              <span>{name}</span>
            </li>
          ))}
        </ul>
        <p>From Junior on, you'll need four groups and a pair.</p>
      </Section>

      <Section title="Turns">
        <ol className="basics__turn">
          <li>
            <span>Each turn, draw one tile...</span>
            <span className="basics__row">
              <Tiles notation={TURN.before} />
              <Tile kind={TURN.drawn} drawn tabIndex={-1} />
            </span>
          </li>
          <li>
            <span>...then discard one.</span>
            <span className="basics__row">
              <Tiles notation={TURN.after} />
              <Tile
                kind={TURN.discarded}
                label={`${tileName(TURN.discarded)}, discarded`}
                tabIndex={-1}
              />
            </span>
          </li>
        </ol>
        <p>When a tile you drew completes your hand, press Win instead of discarding.</p>
      </Section>

      <Section title="Yaku and han">
        <p>A winning hand needs a yaku as well as its groups and pair.</p>
        <p>
          A <strong>yaku</strong> ("role" in Japanese) is a pattern or condition that earns points in a winning hand.
        </p>
        <p>
          Each yaku is worth a number of <strong>han</strong>: the more han, the more points.
        </p>
        <p>Baby has {baby.yaku.length} yaku:</p>
        <YakuList level={baby} ids={baby.yaku} />
      </Section>
    </GuidePage>
  );
}
