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
          <span className="basics__meaning">Introduced the baby, junior, and family mahjong rulesets.</span>
        </li>
        <li>
          <a href="https://dainachiba.github.io/RiichiBooks/">Riichi Book 1 by Daina Chiba</a>
          <span className="basics__meaning">The most comprehensive and popular intermediate strategy book for riichi mahjong</span>
        </li>
        <li>
          <a href="https://riichi.wiki">Riichi Wiki</a>
          <span className="basics__meaning">Riichi rules</span>
        </li>
        <li>
          <a href="https://zanlib.dev">zanlib.dev</a>
          <span className="basics__meaning">The website of this course's author</span>
        </li>
        <li>
          <a href="https://github.com/zanlib0/tanyao">Source code</a>
          <span className="basics__meaning">The GitHub page of this course: source code and issue tracker. Leave your feedback there!</span>
        </li>
      </ul>
    </GuidePage>
  );
}
