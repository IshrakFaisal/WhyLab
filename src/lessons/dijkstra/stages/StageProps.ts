import type { Dispatch } from 'react'
import type { DijkstraAction, DijkstraState } from '../lesson'

export interface StageProps {
  state: DijkstraState
  dispatch: Dispatch<DijkstraAction>
}
