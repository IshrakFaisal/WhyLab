import { useEffect, useReducer } from 'react'
import { Materials } from './components/bench/Materials'
import { Header } from './components/ui/Header'
import { type ConceptId, CONCEPTS } from './concepts/concepts'
import { useRoute } from './hooks/useRoute'
import { DijkstraLesson } from './lessons/dijkstra/DijkstraLesson'
import { dijkstraReducer, startDijkstra } from './lessons/dijkstra/lesson'
import { GreedyLesson } from './lessons/greedy/GreedyLesson'
import { greedyReducer, startGreedy } from './lessons/greedy/lesson'
import { KclLesson } from './lessons/kcl/KclLesson'
import { kclReducer, startKcl } from './lessons/kcl/lesson'
import { KvlLesson } from './lessons/kvl/KvlLesson'
import { kvlReducer, startKvl } from './lessons/kvl/lesson'
import { newtonReducer, startNewton } from './lessons/newton-raphson/lesson'
import { NewtonLesson } from './lessons/newton-raphson/NewtonLesson'
import { momentumReducer, startMomentum } from './lessons/momentum/lesson'
import { MomentumLesson } from './lessons/momentum/MomentumLesson'
import { nortonReducer, startNorton } from './lessons/norton/lesson'
import { NortonLesson } from './lessons/norton/NortonLesson'
import { lessonReducer, startLesson } from './lessons/ohms-law/lesson'
import { OhmsLawLesson } from './lessons/ohms-law/OhmsLawLesson'
import { startThevenin, theveninReducer } from './lessons/thevenin/lesson'
import { TheveninLesson } from './lessons/thevenin/TheveninLesson'
import { SecondWay } from './lessons/second-way/SecondWay'
import { startWays, WAYS, waysReducer } from './lessons/second-way/ways'
import { ChangeMapPage } from './pages/ChangeMapPage'
import { DijkstraLab } from './pages/DijkstraLab'
import { GreedyLab } from './pages/GreedyLab'
import { Home } from './pages/Home'
import { KclLab } from './pages/KclLab'
import { KvlLab } from './pages/KvlLab'
import { MomentumLab } from './pages/MomentumLab'
import { NewtonLab } from './pages/NewtonLab'
import { NortonLab } from './pages/NortonLab'
import { OhmsLawLab } from './pages/OhmsLawLab'
import { RouteMapPage } from './pages/RouteMapPage'
import { StartMapPage } from './pages/StartMapPage'
import { TheveninLab } from './pages/TheveninLab'
import { TruthMapPage } from './pages/TruthMapPage'
import { KCL_MAP } from './simulations/kcl/kcl-map'
import { KVL_MAP } from './simulations/kvl/kvl-map'
import { MOMENTUM_MAP } from './simulations/momentum/momentum-map'
import { NORTON_MAP } from './simulations/norton/norton-map'
import { OHMS_LAW_MAP } from './simulations/ohms-law/ohms-law-map'
import { THEVENIN_MAP } from './simulations/thevenin/thevenin-map'

const MAPS = { 'ohms-law': OHMS_LAW_MAP, kcl: KCL_MAP, kvl: KVL_MAP, thevenin: THEVENIN_MAP, norton: NORTON_MAP, momentum: MOMENTUM_MAP }
const LABS = { 'ohms-law': OhmsLawLab, kcl: KclLab, kvl: KvlLab, thevenin: TheveninLab, norton: NortonLab, dijkstra: DijkstraLab, momentum: MomentumLab, 'newton-raphson': NewtonLab, greedy: GreedyLab }
const titleOf = (concept: ConceptId) => CONCEPTS.find((c) => c.id === concept)!.title

export function App() {
  const route = useRoute()
  // Kept here so a student can visit another page and come back to the same step.
  const [ohmsLaw, dispatchOhmsLaw] = useReducer(lessonReducer, undefined, startLesson)
  const [kcl, dispatchKcl] = useReducer(kclReducer, undefined, startKcl)
  const [kvl, dispatchKvl] = useReducer(kvlReducer, undefined, startKvl)
  const [thevenin, dispatchThevenin] = useReducer(theveninReducer, undefined, startThevenin)
  const [norton, dispatchNorton] = useReducer(nortonReducer, undefined, startNorton)
  const [roads, dispatchRoads] = useReducer(dijkstraReducer, undefined, startDijkstra)
  const [crashes, dispatchCrashes] = useReducer(momentumReducer, undefined, startMomentum)
  const [lines, dispatchLines] = useReducer(newtonReducer, undefined, startNewton)
  const [coins, dispatchCoins] = useReducer(greedyReducer, undefined, startGreedy)

  const [ways, dispatchWays] = useReducer(waysReducer, undefined, startWays)

  const title = route ? { lesson: titleOf(route.concept), 'second-way': WAYS[route.concept].title, lab: 'Free lab', 'truth-map': 'Truth Map' }[route.page] : null
  const address = route ? `${route.concept}/${route.page}` : ''
  useEffect(() => {
    document.title = title ? `${title} | WhyLab` : 'WhyLab'
    window.scrollTo({ top: 0 })
  }, [title, address])

  if (!route) {
    return (
      <>
        <Materials />
        <Header route={null} />
        <Home />
      </>
    )
  }

  const Lab = LABS[route.concept]
  return (
    <>
      <Materials />
      <Header route={route} />
      {route.page === 'truth-map' ? (
        route.concept === 'dijkstra' ? (
          <RouteMapPage />
        ) : route.concept === 'newton-raphson' ? (
          <StartMapPage />
        ) : route.concept === 'greedy' ? (
          <ChangeMapPage />
        ) : (
          <TruthMapPage key={route.concept} subject={MAPS[route.concept]} />
        )
      ) : (
        <main tabIndex={-1} className="outline-none">
          {route.page === 'lab' ? (
            <Lab />
          ) : route.page === 'second-way' ? (
            <SecondWay
              key={route.concept}
              concept={route.concept}
              way={WAYS[route.concept]}
              state={ways[route.concept]}
              dispatch={(action) => dispatchWays({ concept: route.concept, action })}
            />
          ) : route.concept === 'kcl' ? (
            <KclLesson state={kcl} dispatch={dispatchKcl} />
          ) : route.concept === 'kvl' ? (
            <KvlLesson state={kvl} dispatch={dispatchKvl} />
          ) : route.concept === 'thevenin' ? (
            <TheveninLesson state={thevenin} dispatch={dispatchThevenin} />
          ) : route.concept === 'norton' ? (
            <NortonLesson state={norton} dispatch={dispatchNorton} />
          ) : route.concept === 'dijkstra' ? (
            <DijkstraLesson state={roads} dispatch={dispatchRoads} />
          ) : route.concept === 'momentum' ? (
            <MomentumLesson state={crashes} dispatch={dispatchCrashes} />
          ) : route.concept === 'newton-raphson' ? (
            <NewtonLesson state={lines} dispatch={dispatchLines} />
          ) : route.concept === 'greedy' ? (
            <GreedyLesson state={coins} dispatch={dispatchCoins} />
          ) : (
            <OhmsLawLesson state={ohmsLaw} dispatch={dispatchOhmsLaw} />
          )}
        </main>
      )}
    </>
  )
}
