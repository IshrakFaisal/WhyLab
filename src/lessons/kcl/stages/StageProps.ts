import type { Dispatch } from 'react'
import type { KclAction, KclState } from '../lesson'

export interface StageProps {
  state: KclState
  dispatch: Dispatch<KclAction>
}
