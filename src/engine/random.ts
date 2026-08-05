export type RandomSource = () => number

export const systemRandom: RandomSource = () => Math.random()
