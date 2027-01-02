import { type Graph, costOf } from '../../engine/graph-algorithms/graph'

/** A route and what it costs, toll by toll. */
export function RouteCost({ map, route }: { map: Graph; route: readonly string[] }) {
  const tolls = route.slice(1).map((town, i) => costOf(map, [route[i]!, town])!)
  const total = costOf(map, route)!
  return (
    <div role="group" aria-label={`Cheapest route: ${route.join(' to ')}. It costs ${total}.`}>
      <div aria-hidden="true" className="text-center">
        <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-2xl font-extrabold">
          {route.map((town, i) => (
            <span key={town}>
              {i > 0 && <span className="mr-1.5 text-lg font-normal text-muted">→</span>}
              {town}
            </span>
          ))}
        </p>
        <p className="mt-2 font-mono text-lg font-medium text-volt-ink">
          {tolls.length > 1 && <span className="text-muted">{tolls.join(' + ')} = </span>}
          <span className="text-2xl font-bold">{total}</span>
        </p>
      </div>
    </div>
  )
}
