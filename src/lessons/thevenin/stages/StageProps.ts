import type { Dispatch } from 'react'
import type { TheveninAction, TheveninState } from '../lesson'

export interface StageProps {
  state: TheveninState
  dispatch: Dispatch<TheveninAction>
}
