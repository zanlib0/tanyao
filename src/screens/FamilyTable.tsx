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
          <strong>Furiten</strong> is a rule that enables defensive play. Generally speaking, it prevents you from calling ron if you previously discarded one of your waits or passed up on a win. While in furiten, you can still call tsumo.
        </p>

        <p>You cannot call ron on a tile that you have previously discarded.</p>
        <p>This lasts until you change to waits you have not discarded. It also applies to discards of yours that were taken by opponents as chii, pon, or open kan calls.</p>
        <p>If someone discards one of your waits and you do not call ron, you are in furiten until your next draw.</p>
        <p>Note that this also applies to a wait that would not give you a yaku (for example, if you're waiting with a 78 shape in a hand aiming for All Simples, and only a 6 discard would let you win, if an opponent discards a 9, you'd still be in furiten even though you couldn't call ron on that tile).</p>
        <p>If you called riichi, someone discards one of your waits, and you don't call ron, you are in furiten until the end of the hand.</p>
        <p>Because of furiten, if you pay attention to your opponents' discards, you can find tiles that are guaranteed to be <strong>safe</strong>, meaning that if you discard the same tile from your hand, you will not deal into a ron.</p>
      </Section>

      <Section title="Closed Kan">
        <p>
          On your turn, after you draw, you may say “Kan” if you hold four of a tile. None of the four has to
          be the tile you just drew.
        </p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} />
        <p>Set the four to the right of your hand, the two middle ones face down.</p>
        <HandRow notation={CLOSED_KAN_EXAMPLE.before} kans />
        <p className="basics__waits">
          Then draw a replacement tile <Tiles notation={CLOSED_KAN_EXAMPLE.replacement} />
        </p>
        <p>Carry on your turn: win, Kan again or discard.</p>
        <p>
          A Kan counts as one triplet. Your hand stays <strong>closed</strong>, so you can still declare
          Riichi.
        </p>
        <p>No Kan when no tiles are left to draw, or straight after Pon or Chii.</p>
        <p>
          After Riichi, you may Kan only with the tile you just drew, and only if your waits stay the same.
        </p>
      </Section>

      <Section title="At a table">
        <p>
          In the app you may still take a discard after seeing your next draw. At a table you must say “Ron”
          before the next player draws.
        </p>
      </Section>
    </GuidePage>
  );
}
