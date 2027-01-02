import { useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import type { SceneProps, Way } from '../../lessons/second-way/way'
import { Controls } from '../bench/Controls'
import { MotionButton, Stage } from '../bench/Stage'
import { ValueSlider } from '../ValueSlider'

interface Props extends Pick<SceneProps, 'settings' | 'hide' | 'twin'> {
  way: Way
  /** Leave out while the settings are fixed. */
  onChange?: (key: string, value: number) => void
}

/** A picture with its controls underneath. The sliders keep their place when locked, so nothing jumps. */
export function SceneBench({ way, settings, hide, twin, onChange }: Props) {
  const tall = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const { Scene, size, controls, title, caption } = way
  const { width, height } = tall ? size.tall : size.wide
  const corner = tall ? 40 : 52
  return (
    <div className="on-bench">
      <Stage
        layout={{ width, height, strip: { x: 0, y: 0, width, height: 0 }, topWire: 0, rightWire: width, action: { x: width - corner, y: 0 } }}
        label={title}
        below={onChange ? (controls.length > 3 ? 6 : 5.5) : 0}
        action={!reducedMotion && !way.still && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
        caption={caption}
      >
        <Scene settings={settings} hide={hide} twin={twin} tall={tall} running={!paused && !reducedMotion} />
      </Stage>
      {onChange && (
        <Controls columns={controls.length}>
          {controls.map((control) => (
            <ValueSlider {...control} key={control.key} value={settings[control.key]!} onChange={(value) => onChange(control.key, value)} />
          ))}
        </Controls>
      )}
    </div>
  )
}
