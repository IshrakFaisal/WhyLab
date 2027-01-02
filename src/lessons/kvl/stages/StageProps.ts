import type { Dispatch } from 'react'
import type { KvlAction, KvlState } from '../lesson'

export interface StageProps {
  state: KvlState
  dispatch: Dispatch<KvlAction>
}
