import type { Dispatch } from 'react'
import type { NortonAction, NortonState } from '../lesson'

export interface StageProps {
  state: NortonState
  dispatch: Dispatch<NortonAction>
}
