import type { ConceptId } from '../../concepts/concepts'
import { BAG_WAY } from './bag'
import { BEAM_WAY } from './beam'
import { CUPS_WAY } from './cups'
import { FIELD_WAY } from './field'
import { SKATERS_WAY } from './skaters'
import { SHEETS_WAY } from './sheets'
import { STRINGS_WAY } from './strings'
import { TRIPS_WAY } from './trips'
import { WATER_WAY } from './water'
import { startWay, type Way, type WayAction, wayReducer, type WayState } from './way'

export const WAYS: Record<ConceptId, Way> = {
  'ohms-law': WATER_WAY,
  kcl: TRIPS_WAY,
  kvl: CUPS_WAY,
  thevenin: BEAM_WAY,
  norton: SHEETS_WAY,
  dijkstra: STRINGS_WAY,
  momentum: SKATERS_WAY,
  'newton-raphson': FIELD_WAY,
  greedy: BAG_WAY,
}

export type WayStates = Record<ConceptId, WayState>

export const startWays = (): WayStates => ({
  'ohms-law': startWay(WATER_WAY),
  kcl: startWay(TRIPS_WAY),
  kvl: startWay(CUPS_WAY),
  thevenin: startWay(BEAM_WAY),
  norton: startWay(SHEETS_WAY),
  dijkstra: startWay(STRINGS_WAY),
  momentum: startWay(SKATERS_WAY),
  'newton-raphson': startWay(FIELD_WAY),
  greedy: startWay(BAG_WAY),
})

export const waysReducer = (states: WayStates, { concept, action }: { concept: ConceptId; action: WayAction }): WayStates => ({
  ...states,
  [concept]: wayReducer(WAYS[concept], states[concept], action),
})
