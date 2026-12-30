import { FuritenDiagram } from '../components/FuritenDiagram';
import { GuidePage, HandRow, Section, Tiles } from '../components/GuidePage';
import { CLOSED_KAN_EXAMPLE } from '../rules';
import type { PageProps } from './chapters';

/** What a table playing Junior changes to play Family. */
export function FamilyTable({ next, onLeave }: PageProps) {
  return (
    <GuidePage title="Playing Family" next={next} onLeave={onLeave}>
      <p>Family mahjong builds on Junior, adding furiten, closed kans and more yaku.</p>
      <p>In the app, three opponents discard too, so you can ron, though unlike a real game the opponents discard at the same time. At a real table, the play would proceed counter-clockwise and you would call ron before the next player drew their tile.</p>

      <Section title="Furiten">
        <p>
          <strong>Furiten</strong> is a rule that enables defensive play. If a player has let a tile go, that tile is <strong>safe</strong> from them for as long as their hand cannot have changed: if they are waiting on it, they are in furiten and cannot call ron.
        </p>
        <p>A player can let a tile go in three ways:</p>
        <ul className="basics__costs">
          <li>They discarded it: it is safe for the whole hand.</li>
          <li>They did not call ron when someone else discarded it: it is safe until their next draw, since their hand may change then.</li>
          <li>They did not call ron on it after riichi: it is safe for the rest of the hand, since their hand is locked.</li>
        </ul>
        <p>The tile is safe from that player only. The others may still call ron.</p>
        <p>You cannot see Across’s hand, only think of what it might be. Press any tile in your hand to see an example of a hand that waits on it, and if Across could call ron with it.</p>
        <FuritenDiagram />

        <h3>When you are in furiten</h3>
        <p>The same rule applies to you. While in furiten, you cannot call ron on any of your waits, but you can still call tsumo.</p>
        <p>If you discarded even one of your waits, you are in furiten until you change to waits you have not discarded. This includes discards of yours that were taken by opponents as chii, pon, or open kan calls.</p>
        <p>If someone discards one of your waits and you do not call ron, you are in furiten until your next draw. After riichi, you are in furiten until the end of the hand.</p>
        <p>Note that this also applies to a wait that would not give you a yaku (for example, if you're waiting with a 78 shape in a hand aiming for All Simples, and only a 6 discard would let you win, if an opponent discards a 9, you'd still be in furiten even though you couldn't call ron on that tile).</p>
      </Section>

      <Section title="Closed kan">
        <p>
          On your turn, after you draw, you may call <strong>kan</strong> if you have a four of a kind in your hand. This can include the tile you've just drawn, but doesn't have to.
        </p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} />
        <p>If you call a <strong>kan</strong>, set the four to the right of your hand, the two middle ones face down.</p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} kans />
        <p className="basics__waits">
          Then draw a replacement tile <Tiles notation={CLOSED_KAN_EXAMPLE.replacement} />.
        </p>
        <p>Carry on with your turn: discard, call kan again if you have another four of a kind, or tsumo if you drew a winning tile.</p>
        <p>
          A kan always counts as one triplet. Your hand stays <strong>closed</strong>, so you can still declare
          riichi.
        </p>
        <p>You cannot call kan when no tiles are left to draw, or straight after pon or chii.</p>
        <p>
          After riichi, you may kan only with the tile you just drew, and only if your waits stay the same.
        </p>
      </Section>
    </GuidePage>
  );
}
