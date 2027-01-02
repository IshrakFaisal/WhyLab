/** A rectangle of a fixed area, and the square it is turned into. Lengths in metres. */
export type Field = {
  area: number
  width: number
}

/** The side that gives the rectangle its area. */
export const otherSide = ({ area, width }: Field) => area / width

/** Halfway between the two sides. */
export const nextSide = (field: Field) => (field.width + otherSide(field)) / 2

/** The corner that is missing when half the extra strip is moved round: a square with this side. */
export const cornerSide = (field: Field) => Math.abs(field.width - otherSide(field)) / 2
