import type { Dispatch } from 'react'
import type { NewtonAction, NewtonState } from '../lesson'

export interface StageProps {
  state: NewtonState
  dispatch: Dispatch<NewtonAction>
}
