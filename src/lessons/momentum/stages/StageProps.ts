import type { Dispatch } from 'react'
import type { MomentumAction, MomentumState } from '../lesson'

export interface StageProps {
  state: MomentumState
  dispatch: Dispatch<MomentumAction>
}
