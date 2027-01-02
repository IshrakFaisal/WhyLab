import type { Dispatch } from 'react'
import type { GreedyAction, GreedyState } from '../lesson'

export interface StageProps {
  state: GreedyState
  dispatch: Dispatch<GreedyAction>
}
