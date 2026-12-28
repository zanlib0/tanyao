import { GuidePage } from '../components/GuidePage';

export const CREDITS_PATH = '/credits';

const SOURCES = [
  {
    name: 'San Hako Mahjong',
    href: 'https://san-hako-mahjong.blogspot.com/p/beginners-mahjong-three-easy-variants.html',
    use: 'The Baby, Junior and Family levels',
  },
  { name: 'Riichi Books', href: 'https://dainachiba.github.io/RiichiBooks/', use: 'Strategy, by Daina Chiba' },
  { name: 'Riichi Wiki', href: 'https://riichi.wiki', use: 'Riichi rules' },
];

/** What Tanyao is based on. Not a stop on the road, so nothing follows it. */
export function Credits({ onLeave }: { onLeave: () => void }) {
  return (
    <GuidePage title="Credits" next={null} onLeave={onLeave}>
      <ul className="credits">
        {SOURCES.map(({ name, href, use }) => (
          <li key={href}>
            <a href={href}>{name}</a>
            <span className="basics__meaning">{use}</span>
          </li>
        ))}
      </ul>
    </GuidePage>
  );
}
