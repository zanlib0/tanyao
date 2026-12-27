/** What a mnemonic describes, drawn over the tile's art. Approved as they are: not to be redrawn. */
import type { ReactNode } from 'react';
import type { TileKind } from '../rules';

/** In the coordinates of the art, 300 x 400. */
const TRACINGS: Partial<Record<TileKind, ReactNode>> = {
  '4m': (
    <>
      <path d="M42,46 L100,110" />
      <path d="M133,52 C140,72 137,86 132,102" />
      <path d="M187,28 L171,102" />
      <path d="M256,44 C262,70 235,92 212,110" />
    </>
  ),
  '5m': (
    <path d="M250,18 C215,12 200,38 166,36 L153,82 C172,78 185,68 203,62 L201,116 C180,110 155,112 134,124" />
  ),
  '6m': (
    <>
      <g strokeWidth="7" stroke="#b4601c">
        <path d="M60,70 C120,72 180,62 250,62" />
        <path d="M126,104 C105,128 75,138 45,142" />
        <path d="M168,100 C185,115 205,128 218,142" />
      </g>
      <g stroke="#b4601c" strokeWidth="5">
        <path fill="#f8f1df" d="M118,58 L176,58 L168,118 L126,118 Z" />
        <path d="M147,60 V117 M121,78 H173 M124,98 H170" />
      </g>
      <g stroke="#f8f1df" strokeWidth="5">
        <path d="M124,24 v3 M140,24 v3 M122,37 Q132,45 142,37" />
      </g>
    </>
  ),
  '7m': (
    <>
      <path d="M114,20 C118,60 120,90 126,114 C150,122 175,122 193,116" />
      <path d="M88,109 C115,103 135,90 158,68" />
    </>
  ),
  '8m': (
    <g stroke="#b4601c" strokeWidth="7">
      <ellipse cx="89" cy="110" rx="66" ry="29" transform="rotate(-25 89 110)" />
      <ellipse cx="200" cy="80" rx="104" ry="38" transform="rotate(43 200 80)" />
    </g>
  ),
  '9m': (
    <path d="M50,123 C105,105 130,80 131,48 C140,40 150,36 162,36 C155,70 152,105 172,125 C190,135 225,132 243,122" />
  ),
  '1z': (
    <>
      <path d="M18,298 C65,282 100,258 120,220 L205,212 C225,260 250,290 280,298" />
      <path d="M155,218 C156,280 150,330 146,380" />
    </>
  ),
  '3z': (
    <path d="M42,185 C72,225 88,275 98,322 L155,322 L176,140 M155,322 L200,320 C212,270 240,225 262,200" />
  ),
  '4z': (
    <path d="M70,185 C66,230 52,262 44,296 C90,255 130,232 176,206 C174,240 174,270 178,300" />
  ),
};

/** Lies exactly over the art. Nothing for a tile whose mnemonic describes no shape. */
export function Tracing({ kind }: { kind: TileKind }) {
  const drawing = TRACINGS[kind];
  if (!drawing) return null;
  return (
    <svg
      className="tile__tracing"
      viewBox="0 0 300 400"
      fill="none"
      stroke="#ffc266"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {drawing}
    </svg>
  );
}
