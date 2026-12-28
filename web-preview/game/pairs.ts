import type { Transaction } from './match.ts'

// Only register measured pairs. A promotion uses the incoming actor here,
// then the promoted model when the board displays the committed position.
export const pairs = {
  qn:{attack:'throne',target:'n',label:'Hậu ăn Mã'},
  qp:{attack:'throne',target:'p',label:'Hậu ăn Tốt'},
  pp:{attack:'squash',target:'p',label:'Tốt ăn Tốt'},
  pq:{attack:'squash',target:'q',label:'Tốt ăn Hậu'},
} as const

export function pairing({before,move}:Transaction) {
  if(!move.captured)return null
  const actor=before.men.find(m=>m.square===move.from)
  if(!actor)return null
  const key=actor.type+move.captured
  return Object.hasOwn(pairs,key) ? pairs[key as keyof typeof pairs] : null
}
