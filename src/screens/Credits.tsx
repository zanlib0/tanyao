import { Caption } from '../components/Caption';
import { GuidePage } from '../components/GuidePage';

export const CREDITS_PATH = '/credits';

/** What Tanyao is based on. Not a stop on the road, so nothing follows it. */
export function Credits({ onLeave }: { onLeave: () => void }) {
  return (
    <GuidePage title="Credits" next={null} onLeave={onLeave}>
      <ul className="credits">
        <li>
          <a href="https://san-hako-mahjong.blogspot.com/p/beginners-mahjong-three-easy-variants.html">
            San Hako Mahjong
          </a>
          <Caption>Introduced the baby, junior, and family mahjong rulesets.</Caption>
        </li>
        <li>
          <a href="https://dainachiba.github.io/RiichiBooks/">Riichi Book 1 by Daina Chiba</a>
          <Caption>The most comprehensive and popular intermediate strategy book for riichi mahjong</Caption>
        </li>
        <li>
          <a href="https://riichi.wiki">Riichi Wiki</a>
          <Caption>Riichi rules</Caption>
        </li>
        <li>
          <a href="https://zanlib.dev">zanlib.dev</a>
          <Caption>The website of this course's author</Caption>
        </li>
        <li>
          <a href="https://github.com/zanlib0/tanyao">Source code</a>
          <Caption>The GitHub page of this course: source code and issue tracker. Leave your feedback there!</Caption>
        </li>
      </ul>
    </GuidePage>
  );
}
