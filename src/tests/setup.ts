import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no canvas. The real drawing is checked in Chrome by the e2e tests.
HTMLCanvasElement.prototype.getContext = () => null

afterEach(cleanup)

// jsdom does not scroll.
window.scrollTo = () => {}
