/** Metal, enamel and glass, shared by every drawing on the page. Rendered once, near the top of the app. */
export function Materials() {
  const stops = (...list: [number, string, number?][]) =>
    list.map(([offset, colour, opacity]) => <stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />)
  const down = { x1: 0, y1: 0, x2: 0, y2: 1 }
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <linearGradient id="m-brass" {...down}>
          {stops([0, '#f7d99a'], [0.18, '#dca65c'], [0.6, '#a96f35'], [1, '#70451d'])}
        </linearGradient>
        <linearGradient id="m-steel" {...down}>
          {stops([0, '#6d878b'], [0.05, '#4a6367'], [0.5, '#3a5257'], [1, '#283e43'])}
        </linearGradient>
        <linearGradient id="m-copper" {...down}>
          {stops([0, '#f3b08f'], [0.18, '#cf7a52'], [0.6, '#9c4f2e'], [1, '#63301a'])}
        </linearGradient>
        <linearGradient id="m-silver" {...down}>
          {stops([0, '#f4f8f8'], [0.18, '#c3d0d1'], [0.6, '#8b9d9f'], [1, '#55686b'])}
        </linearGradient>
        <linearGradient id="m-case" {...down}>
          {stops([0, '#1d4148'], [1, '#122d33'])}
        </linearGradient>
        <linearGradient id="m-bezel" x1="0.15" y1="0" x2="0.85" y2="1">
          {stops([0, '#8fa6a8'], [0.35, '#33484c'], [0.7, '#0c1c1f'], [1, '#4f6669'])}
        </linearGradient>
        <radialGradient id="m-enamel" cx="0.42" cy="0.3" r="0.85">
          {stops([0, '#fffdf6'], [0.7, '#efebdf'], [1, '#cfc9b8'])}
        </radialGradient>
        <linearGradient id="m-round-cell" x1="0" y1="0" x2="1" y2="0">
          {stops([0, '#000', 0.5], [0.2, '#fff', 0.08], [0.32, '#fff', 0.38], [0.48, '#fff', 0.04], [1, '#000', 0.55])}
        </linearGradient>
        <linearGradient id="m-round-tube" {...down}>
          {stops([0, '#8a9a9a'], [0.22, '#b9c5c2'], [0.55, '#5a6c6e'], [1, '#22363a'])}
        </linearGradient>
        <radialGradient id="m-heat">
          {stops([0, '#ffb066', 0.85], [0.22, '#ff7a2e', 0.45], [0.55, '#e0481a', 0.14], [1, '#e0481a', 0])}
        </radialGradient>
      </defs>
    </svg>
  )
}
