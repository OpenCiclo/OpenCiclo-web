// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { SignupMethod } from "@/lib/client/signup-consent";

const LINE = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Rows of the phrase picture: how long each of the 12 words is drawn. */
const WORDS = [
  [14, 17, 12],
  [17, 12, 15],
  [12, 16, 17],
  [16, 13, 14],
];

/**
 * What each way to start looks like: the same diary on two devices, 12 words,
 * or one phone that keeps it. Decoration: the card's title says it in words.
 */
export function OptionPicture({ method }: { method: SignupMethod }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className="size-16 shrink-0">
      {method === "email" ? (
        <>
          <path {...LINE} d="M46 19v-2a4 4 0 0 0-4-4H10a4 4 0 0 0-4 4v19a4 4 0 0 0 4 4h28M2 47h36" />
          <rect {...LINE} x="42" y="24" width="18" height="31" rx="4" />
          <path className="fill-(--ring)" d="M25 32a5 5 0 0 0 5-5c0-3-3.5-4.5-5-8-1.5 3.5-5 5-5 8a5 5 0 0 0 5 5z" />
          <path className="fill-(--ring)" d="M51 45a4 4 0 0 0 4-4c0-2.4-2.8-3.6-4-6.4-1.2 2.8-4 4-4 6.4a4 4 0 0 0 4 4z" />
        </>
      ) : method === "phrase" ? (
        WORDS.flatMap((row, y) =>
          row.map((width, x) => (
            <rect
              key={`${x}-${y}`}
              x={4 + x * 20}
              y={11 + y * 12}
              width={width}
              height="6.5"
              rx="3.25"
              className={x === 1 && y === 1 ? "fill-(--ring)" : "fill-current opacity-80"}
            />
          )),
        )
      ) : (
        <>
          <path {...LINE} d="M29 52h6" />
          <rect {...LINE} x="18" y="5" width="28" height="54" rx="6" />
          <rect x="24.5" y="27" width="15" height="12" rx="3" className="fill-(--ring)" />
          <path {...LINE} className="stroke-(--ring)" d="M27.5 27v-3a4.5 4.5 0 0 1 9 0v3" />
        </>
      )}
    </svg>
  );
}
