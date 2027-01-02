import type { Dispatch } from 'react'
import type { LessonAction, LessonState } from '../lesson'

export interface StageProps {
  state: LessonState
  dispatch: Dispatch<LessonAction>
}
