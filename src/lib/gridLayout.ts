// Column count and picture shape for the tile grids on the landing pages (Home, Design Work, Weddings).
export const SHAPES: Record<string, string> = {
  '7/5': '7 / 5',
  '3/2': '3 / 2',
  '16/9': '16 / 9',
  '1/1': '1 / 1',
  '4/5': '4 / 5',
  '2/3': '2 / 3',
}

export interface GridLayout {
  /** 1 to 4 */
  cols: number
  /** CSS aspect-ratio value */
  ratio: string
}

export function gridLayout(cols: string | null | undefined, shape: string | null | undefined, defaultCols: number): GridLayout {
  const n = Number(cols)
  return {
    cols: n >= 1 && n <= 4 ? n : defaultCols,
    ratio: SHAPES[shape ?? ''] ?? SHAPES['7/5'],
  }
}
