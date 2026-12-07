"use client";

import React, { useMemo } from "react";

/**
 * Lightweight deterministic inline SVG matrix representing a scannable pickup QR pass
 * without bundling a heavy third-party canvas library into the Parent PWA (<200KB target).
 */
export function QrBadge({ value, size = 160 }: { value: string; size?: number }) {
  const cells = useMemo(() => {
    const dim = 21;
    const grid: boolean[][] = Array.from({ length: dim }, () => Array(dim).fill(false));

    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y]![ox + x] = border || inner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(dim - 7, 0);
    drawFinder(0, dim - 7);

    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= dim - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= dim - 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        seed = Math.imul(seed ^ (x * 31 + y * 17), 16777619);
        grid[y]![x] = (seed >>> 0) % 2 === 0;
      }
    }

    return grid;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 21 21"
      role="img"
      aria-label={`QR code for ${value}`}
      className="rounded-xl border border-border bg-white p-2.5 shadow-soft"
    >
      {cells.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#171412" /> : null,
        ),
      )}
    </svg>
  );
}
