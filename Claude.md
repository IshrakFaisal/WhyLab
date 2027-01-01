# WhyLab — Project Context

## 1. Project overview

**Project name:** WhyLab

**Tagline:** Discover where every formula comes from.

**Project type:** Interactive educational simulation web application.

**Target audience:** University students worldwide, particularly STEM students.

**Subjects:** Computer Science (CSE), Electrical Engineering (EEE), Mathematics and Physics.

**Purpose:** Cosmo Hacks 2026 hackathon.

WhyLab helps students discover the origins, mathematical derivations, underlying principles and limitations of scientific laws, engineering theorems and computational algorithms through interactive experimentation.

Students should experience how a theoretical rule is developed, understand why it works and explore the conditions under which it applies.

## 2. Problem statement

University students often face the following problems.

- Memorizing formulas without understanding their origins.
- Understanding worked examples but struggling with modified questions.
- Difficulty connecting mathematical equations with physical phenomena.
- Lack of access to physical laboratory equipment.
- Difficulty understanding the assumptions behind scientific laws.
- Treating interconnected academic concepts as isolated topics.

WhyLab addresses these problems through interactive, discovery-based learning.

## 3. Non-negotiable requirements

- The application must operate entirely without AI.
- Do not integrate LLMs, AI APIs, machine learning models or paid AI services.
- K-Means and Gradient Descent may be taught as small, transparent step-by-step algorithms. This does not permit any trained model or ML library.
- All simulations must use deterministic mathematical models, physics equations and algorithms.
- Generated questions and counterexamples must use procedural generation.
- Mathematical results must be accurate and verifiable.
- The application should be responsive and accessible.
- Core simulations should work offline.
- Never show an unfinished lab as finished. Concepts without a working lab are labelled "Planned".
- Prioritize educational value, functionality and technical correctness.
- Maintain modular, readable and extensible source code.
- Claude Code may be used as a development assistant. The finished application must have no AI dependency.

## 4. Competitor research

Existing platforms include:

| Competitor | Main functionality |
|---|---|
| PhET | Interactive scientific simulations and experimentation |
| Falstad | Real-time electrical circuit simulation |
| Circuit Tutor | Interactive circuit analysis and equation-solving exercises |
| IIT Virtual Labs | Guided laboratory experiments and theorem verification |
| Breadboard Simulator | Circuit experimentation and equivalent circuit exercises |
| VisuAlgo | Interactive visualization of computer science algorithms |

WhyLab must have its own original visual identity and learning experience.

Our proposed differentiation is the combination of:

- Student-created mathematical hypotheses.
- Automatic counterexample generation.
- Interactive derivation of theoretical rules.
- Exploration of assumptions and limitations.
- Visual relationships between scientific laws.
- Synchronized comparisons of equivalent physical systems.
- Reverse engineering challenges.

Individual features may already exist in other products. Do not claim that WhyLab is the world's first platform without evidence.

## 5. Core learning workflow

Every full lab, in every subject, should follow a consistent learning process. For algorithms, "variables" are the inputs (graph, list, coins) and "measurements" are counts and results (path cost, comparisons, steps).

1. Introduce a physical phenomenon or theoretical problem.
2. Allow the student to manipulate variables.
3. Ask the student to predict the outcome.
4. Run the simulation.
5. Collect observations and measurements.
6. Allow the student to propose a mathematical relationship.
7. Test the proposed relationship against additional conditions.
8. Generate a counterexample when possible.
9. Reveal the established equation.
10. Explain its physical or mathematical origin.
11. Demonstrate its assumptions and limitations.
12. Provide an application challenge.
13. Save the finished lab locally in the browser.

## 6. Main features

### Signature feature — Truth Map

This is the centre of WhyLab. Every full lab must have one.

A Truth Map shows where a student's claim is true and where it is false. Each point is one set of conditions. The app runs the claim and the trusted model at every point and marks it "holds" or "fails".

- Two conditions form the axes. Other conditions stay fixed and are shown beside the map.
- A formula holds when its error is within the lab's stated tolerance (5% for Ohm's Law).
- Show the percentage of the tested grid where the claim holds. Describe it as agreement with tested points, never as proof.
- Selecting a point shows the prediction, the model's result and the difference.
- Students can edit their claim and watch the map change.
- "Break the Assumptions" redraws the same map, so students see the textbook rule lose territory too.
- Do not rely on color alone. Use a pattern or label as well, and make point selection work by keyboard.

| Lab | Axes | Claim | Expected map |
|---|---|---|---|
| Ohm's Law | Resistance, current | V = 10 × I | A narrow strip around 10 Ω |
| Dijkstra | Direct edge cost, two-edge route cost | The fewest edges are always the cheapest | Holds only where the direct edge costs no more |
| Momentum | Bounciness e, mass ratio | Kinetic energy is conserved (carts moving at different speeds) | Holds near e = 1 |
| Newton–Raphson | Starting point, function parameter | Every start reaches a root | Gaps where the method repeats or fails |

### Feature A — Interactive Simulation

Provide real-time visual simulations where students manipulate variables using sliders, inputs, switches and interactive components.

Each simulation may include:

- Animated circuits.
- Adjustable component values.
- Real-time numerical measurements.
- Interactive graphs.
- Observation tables.
- Reset controls.
- Play and pause controls where appropriate.

### Feature B — Discover Your Own Law

Initially hide the theoretical equation.

Allow students to collect experimental data and construct their own mathematical hypotheses using variables, operators and constants.

For example:

- V = I + R
- V = 10 × I
- V = I × R

Use a mathematical expression parser to evaluate the student's hypothesis safely.

Never execute arbitrary user input using eval or Function.

Provide dimensional consistency checks where applicable.

Not every subject uses formulas, so WhyLab supports two kinds of hypothesis:

| Type | How the student builds it | Used for | Example |
|---|---|---|---|
| Formula claim | Expression editor | EEE, Physics, some Mathematics | V = 10 × I |
| Rule claim | Sentence built from dropdown blocks | CSE, some Mathematics | "[Fewest edges] always gives [the lowest total cost]" |

Rule claims come from a fixed set of supported options. Do not accept free text, because it cannot be checked reliably without AI.

### Feature C — Prove Me Wrong

This works together with the Truth Map: it finds one clear failing case and marks it on the map.

When students construct a mathematical hypothesis, the application should systematically test it against different valid parameter combinations.

For example, a student proposes:

V = 10 Ω × I

The formula works for a 10 Ω resistor. The system changes the resistance to 20 Ω and finds a case where the hypothesis fails.

Display:

- The new experimental conditions.
- The student's predicted result.
- The simulated result.
- The difference between them.
- An explanation of why the hypothesis failed.

The same feature works for algorithms. For example, a student claims:

"Taking the largest coin first always uses the fewest coins."

The system finds coins {1, 3, 4} and target 6. The student's rule uses 3 coins (4 + 1 + 1), but 2 coins are enough (3 + 3).

For rule claims, run the student's rule and a trusted reference method on the same input, then compare the results. Prefer the smallest failing input, because it is the easiest to understand.

Implementation should use deterministic parameter search, boundary cases and seeded random sampling.

Passing a finite number of tests means the hypothesis agrees with the tested conditions. It does not constitute a mathematical proof.

### Feature D — Derivation Mode

Explain the origins of every law using step-by-step interactive derivations.

Connect each mathematical step to the corresponding physical phenomenon, measurement or previously established principle.

Clearly distinguish empirical laws, mathematical theorems and conservation principles.

### Feature E — Break the Assumptions

Allow students to modify the assumptions of a simulation.

Show why the original formula may become insufficient under different conditions.

Examples include nonlinear resistors, changing magnetic flux, charge accumulation and nonlinear electrical networks.

Clearly explain the physical conditions and avoid implying that fundamental conservation laws cease to hold.

### Feature F — Theory Family Tree

**Status: after the hackathon.** Do not build this before submission.

Create an interactive knowledge graph connecting concepts and prerequisites.

For example:

- Conservation of charge connects to KCL.
- Electric potential and electromagnetic principles connect to KVL.
- Ohmic material behavior connects to Ohm's Law.
- Ohm's Law, KCL and KVL connect to linear circuit analysis.
- Linear circuit analysis connects to Thevenin's and Norton's Theorems.
- Thevenin and Norton equivalents connect to source transformation.

Students should be able to click a concept to explore its prerequisites, derivation, applications and related simulations.

Implement the graph using standard graph data structures.

### Feature G — Parallel Simulation

Display two or more synchronized systems side by side.

For example, compare:

- Original electrical circuit.
- Thevenin equivalent circuit.
- Norton equivalent circuit.

Changing the load resistance must update all representations simultaneously.

The student should observe whether the systems have identical terminal voltage and current.

### Feature H — Reverse Engineering

**Status: after the hackathon.** Do not build this before submission.

Present a system with hidden internal properties.

Allow the student to discover its parameters using measurements and construct an equivalent mathematical or physical model.

Automatically validate the proposed model against multiple test conditions.

## 7. Release scope and lab specifications

WhyLab covers 55 concepts across four subjects. They are not all built at the same depth.

| Stage | What is built | When |
|---|---|---|
| 1 — Must ship | One full lab per subject: Ohm's Law (EEE), Dijkstra's Algorithm (CSE), Conservation of Momentum (Physics), Newton–Raphson Method (Mathematics) | Before submission |
| 2 — If Stage 1 is finished and tested | In this order: Thevenin + Norton, Greedy Algorithm, KCL, KVL, Hooke's Law, Central Limit Theorem | Before submission if time allows |
| Planned | All other concepts in Section 14. They appear in the library with the claim and counterexample as readable text, labelled "Planned" | After the hackathon |

Do not start a Stage 2 lab until all four Stage 1 labs work from start to finish.

### Simulation 1 — Ohm's Law

**Objective**

Help students discover the relationship between voltage, current and resistance.

**Virtual components**

- DC voltage source.
- Resistor.
- Ammeter.
- Voltmeter.
- Connecting wires.
- Power switch.

**Interactions**

- Adjust supply voltage.
- Adjust resistance.
- Record voltage and current measurements.
- Plot voltage against current.
- Calculate the slope of the graph.
- Construct a mathematical hypothesis.

**Established equation**

V = IR

**Origin**

Ohm's Law describes the approximately linear relationship between voltage and current for ohmic materials under appropriate physical conditions, including constant temperature.

**Assumption testing**

Compare an ideal resistor with a simple nonlinear component model.

### Simulation 2 — Kirchhoff's Current Law (KCL)

**Objective**

Help students discover how current behaves at an electrical junction.

**Interactions**

- Modify branch resistances.
- Observe current entering and leaving the junction.
- View animated charge movement.
- Predict unknown branch currents.
- Construct a mathematical relationship.

**Established equation**

Sum of incoming currents = Sum of outgoing currents

**Origin**

Conservation of electric charge.

**Assumption testing**

Illustrate temporary charge accumulation using the relationship between net incoming current and the rate of change of stored charge.

Explain that charge conservation continues to hold and that capacitor branch currents must be accounted for appropriately.

### Simulation 3 — Kirchhoff's Voltage Law (KVL)

**Objective**

Help students understand voltage changes around a closed circuit.

**Interactions**

- Change battery voltage.
- Adjust series resistances.
- Change loop traversal direction.
- Observe voltage gains and drops.
- Visualize energy transferred per unit charge.
- Construct a loop equation.

**Established equation**

The algebraic sum of voltage changes around a closed loop is zero for the standard lumped-circuit model.

**Origin**

Electric potential and energy relationships.

**Assumption testing**

Explain the effect of changing magnetic flux and the need to account for induced electromotive force.

### Simulation 4 — Thevenin's Theorem

**Objective**

Discover how a linear two-terminal network can be represented by an equivalent voltage source and series resistance.

**Interactions**

- Change load resistance.
- Measure terminal voltage and load current.
- Remove the load and measure open-circuit voltage.
- Determine equivalent resistance.
- Plot the terminal voltage-current relationship.
- Construct the equivalent network.
- Compare the original and equivalent circuits.

**Established equations**

Vth = Open-circuit voltage

VL = Vth − IL × Rth

IL = Vth / (Rth + RL)

**Origin**

The linear terminal voltage-current relationship of a linear electrical network.

**Assumption testing**

Introduce a nonlinear element and show why a fixed linear equivalent cannot describe every operating point.

### Simulation 5 — Norton's Theorem

**Objective**

Discover the current-source representation of a linear two-terminal network.

**Interactions**

- Measure short-circuit current in a safe virtual environment.
- Determine equivalent resistance.
- Create a parallel current source and resistor.
- Modify load resistance.
- Compare original, Thevenin and Norton circuits.

**Established equations**

IN = Vth / Rth

RN = Rth

**Origin**

The same linear terminal behavior described by Thevenin's Theorem, expressed using a current source.

### Simulation 6 — Dijkstra's Algorithm (CSE)

**Objective**

Help students discover how to find the cheapest route, and why the method needs non-negative costs.

**Interactions**

- Edit a small weighted graph: add nodes, add edges and change weights.
- Predict the cheapest path.
- Step forwards and backwards through the algorithm.
- Watch the distance table and the settled nodes update.
- Build a rule claim, such as "the path with the fewest edges is always the cheapest".

**Established rule**

Repeatedly settle the unsettled node with the smallest known distance, then update its neighbours.

**Origin**

When no edge is negative, a longer route can never become cheaper later, so the nearest unsettled node is already final.

**Assumption testing**

Allow one negative edge. With A→B = 2, A→C = 5 and C→B = −4, the algorithm settles B at 2, but the true cost is 1. Use Bellman–Ford as the reference method and report negative cycles clearly.

### Simulation 7 — Conservation of Momentum (Physics)

**Objective**

Let students discover which quantity stays the same in a collision.

**Interactions**

- Set the mass and velocity of two carts on a frictionless track.
- Set the bounciness (coefficient of restitution, e, from 0 to 1).
- Record values before and after the collision.
- Build a formula from m1, m2, v1 and v2, and test whether its total stays constant.

**Established equation**

m1 v1 + m2 v2 = m1 v1′ + m2 v2′

**Origin**

The carts push on each other with equal and opposite forces for the same time, so their momentum changes cancel.

**Assumption testing**

Add an outside force, such as friction, and show that the carts' total momentum changes. Explain that momentum is still conserved once the ground is included.

### Simulation 8 — Newton–Raphson Method (Mathematics)

**Objective**

Help students discover how tangent lines lead to a root, and when they fail.

**Interactions**

- Choose a function and drag the starting point.
- Predict where the next guess will land.
- Step through the tangent lines.
- Plot the error at each step.
- Build a rule claim, such as "every starting point reaches a root".

**Established equation**

x(n+1) = x(n) − f(x(n)) / f′(x(n))

**Origin**

Replace the curve with its tangent line and find where that line crosses zero.

**Assumption testing**

Use f(x) = x³ − 2x + 2 from x = 0, which repeats 0, 1, 0, 1. Also handle a zero slope and stop after a fixed number of steps.

## 8. Recommended technical architecture

Inspect the existing repository before selecting or changing its architecture.

For a new project, use the following stack unless there is a strong technical reason to choose otherwise.

| Component | Technology |
|---|---|
| Frontend | React and TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Circuit diagrams | SVG |
| Scientific visualizations | SVG / Canvas |
| Graphs | D3.js or Recharts |
| Mathematical expressions | Math.js |
| Mathematical typesetting | KaTeX |
| Knowledge graph | React Flow |
| Circuit simulation | Modified Nodal Analysis |
| State management | React state or Zustand |
| Local persistence | IndexedDB |
| Offline functionality | Progressive Web App |
| Testing | Vitest and Playwright |
| Deployment | Vercel |
| Version control | GitHub |

Avoid unnecessary backend infrastructure for the initial release. Implement simulations and learning logic in the browser.

## 9. Circuit simulation engine

Develop a reusable circuit solver supporting:

- Nodes.
- Wires.
- Ideal resistors.
- Independent DC voltage sources.
- Independent DC current sources.
- Ground reference.
- Voltage measurement.
- Current measurement.
- Component power calculations.

Use Modified Nodal Analysis for supported linear DC networks.

The solver should:

- Construct the matrix representation of the circuit.
- Solve node voltages and source currents.
- Calculate branch currents.
- Verify KCL and KVL residuals.
- Handle disconnected circuits.
- Detect singular or invalid matrices.
- Prevent division by zero and invalid component values.
- Return clear errors.

Use separate, clearly documented models for nonlinear and transient demonstrations. Do not pretend the linear DC solver supports arbitrary nonlinear or time-dependent circuits.

### Engines for the other subjects

Each lab supplies its own engine behind one shared interface, so the hypothesis, counterexample and progress features are written once.

```ts
interface LabEngine<Input, Result> {
  validate(input: Input): string[];          // readable errors, empty if valid
  run(input: Input): Result;                 // the trusted result
  generate(seed: number): Input;             // reproducible test inputs
  boundaryCases(): Input[];                  // known tricky inputs, tried first
}
```

| Subject | Stage 1 engine |
|---|---|
| EEE | Direct Ohm's Law model first; Modified Nodal Analysis is needed from Thevenin onwards |
| CSE | Dijkstra step recorder, checked against Bellman–Ford |
| Physics | Exact 1D collision equations with restitution |
| Mathematics | Newton–Raphson step recorder with a zero-slope check and a step limit |

## 10. Mathematical hypothesis engine

Implement a reusable engine that supports:

1. Expression parsing.
2. Abstract Syntax Trees.
3. Variable validation.
4. Mathematical evaluation.
5. Dimensional analysis.
6. Numerical tolerance checking.
7. Parameter generation.
8. Counterexample search.
9. Error reporting.
10. Reproducible test cases.

Only allow explicitly supported mathematical operators and functions.

Expressions should be evaluated against the same physical conditions used by the simulation engine.

## 11. User interface

The design should have a modern, professional scientific laboratory aesthetic.

### Main pages

- Landing page.
- Learning dashboard.
- Concept library.
- Interactive simulation workspace.
- About and methodology.

After the hackathon: theory family tree, challenges page and progress dashboard.

### Simulation workspace

Include:

- Interactive circuit diagram.
- Variable controls.
- Real-time measurements.
- Observation table.
- Graph visualization.
- Hypothesis editor.
- Results and explanations.
- Derivation steps.
- Challenge controls.

Keep the interface uncluttered and ensure that students can focus on the experiment.

Support both desktop and mobile screen sizes.

Use consistent component styling, meaningful colors and readable mathematical notation.

Avoid excessive animations or unnecessary decorative elements.

## 12. Suggested project structure

```text
whylab/
├── public/
├── src/
│   ├── components/
│   │   ├── simulation/
│   │   ├── circuit/
│   │   ├── graphs/
│   │   ├── math/
│   │   └── ui/
│   ├── pages/
│   ├── simulations/
│   │   ├── ohms-law/
│   │   ├── kcl/
│   │   ├── kvl/
│   │   ├── thevenin/
│   │   ├── norton/
│   │   ├── dijkstra/
│   │   ├── momentum/
│   │   └── newton-raphson/
│   ├── engine/
│   │   ├── circuit-solver/
│   │   ├── graph-algorithms/
│   │   ├── mechanics/
│   │   ├── numerical-methods/
│   │   ├── rule-claims/
│   │   ├── expression-parser/
│   │   ├── dimensional-analysis/
│   │   └── counterexamples/
│   ├── concepts/
│   ├── data/
│   ├── hooks/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   └── tests/
├── README.md
├── CLAUDE.md
└── package.json
```

The structure may be adjusted to suit the implementation.

## 13. Numerical verification

Include automated tests based on known results. Every counterexample shown in a working lab must also be an automated test.

### Ohm's Law

- V = 10 V
- R = 5 Ω
- Expected current = 2 A

### KCL

- Incoming current = 3 A + 2 A
- Outgoing current = 4 A + 1 A
- Expected residual = 0 A

### KVL

- Source voltage = 12 V
- Voltage drops = 2 V, 4 V and 6 V
- Expected loop residual = 0 V

### Thevenin and Norton

Use an 18 V voltage source connected to a 6 Ω series resistor and a 12 Ω shunt resistor.

Connect the load across the 12 Ω resistor.

Expected equivalent parameters:

- Vth = 12 V
- Rth = 4 Ω
- IN = 3 A
- RN = 4 Ω

| Load resistance | Expected load current | Expected load voltage |
|---:|---:|---:|
| 2 Ω | 2 A | 4 V |
| 4 Ω | 1.5 A | 6 V |
| 8 Ω | 1 A | 8 V |
| 20 Ω | 0.5 A | 10 V |

The original circuit, Thevenin equivalent and Norton equivalent must produce matching terminal results within numerical tolerance.

### Dijkstra

- Edges A-C = 10, A-B = 1, B-C = 1: cheapest A to C = 2, while the fewest-edges path costs 10.
- Directed edges A→B = 2, A→C = 5, C→B = −4: Dijkstra gives B = 2, Bellman–Ford gives B = 1.

### Conservation of Momentum

- m1 = 1 kg at 2 m/s, m2 = 1 kg at rest, e = 0: both move at 1 m/s. Momentum 2 → 2 kg·m/s, kinetic energy 2 → 1 J.
- Same carts, e = 1: the velocities become 0 and 2 m/s. Kinetic energy stays 2 J.

### Newton–Raphson

- f(x) = x² − 2 from x = 1: converges to 1.41421356.
- f(x) = x³ − 2x + 2 from x = 0: repeats 0, 1, 0, 1 and must be reported as not converging.

## 14. Full concept catalogue

Each concept has a common wrong claim and a specific counterexample. This table is the content source for the concept library. Stage 1, 2 and Planned are defined in Section 7.

### CSE (20)

| Concept | Claim to test | Counterexample | Stage |
|---|---|---|---|
| DFS | DFS finds the shortest path | Triangle A-B, B-C, A-C: DFS can reach C through B (2 edges) when 1 edge is enough | Planned |
| BFS | The path with the fewest edges is the cheapest | A-C costs 10, but A-B-C costs 1 + 1 = 2 | Planned |
| Dijkstra's Algorithm | It works with any edge weights | A→B = 2, A→C = 5, C→B = −4: it settles B at 2, but the true cost is 1 | 1 |
| A* Algorithm | Any heuristic gives the best path | S→A→G costs 2 and S→G costs 3. If h(A) = 5, A* returns the cost-3 path | Planned |
| Kruskal's Algorithm | Just take the cheapest edges; no cycle check needed | Triangle with edges 1, 2, 3 plus node D joined by an edge of 10: the 3 cheapest edges form a cycle and miss D | Planned |
| Prim's Algorithm | The minimum spanning tree also gives shortest paths | AB = 2, BC = 2, AC = 3: A to C is 4 through the tree, but 3 directly | Planned |
| Binary Search | It works on any list | Searching for 3 in [3, 1, 2] reports "not found" | Planned |
| Merge Sort | It always makes fewer comparisons than insertion sort | 8 sorted items: merge sort makes 12 comparisons, insertion sort makes 7 | Planned |
| Quick Sort | It is always O(n log n) | 8 sorted items with the first item as pivot: 28 comparisons, the worst case | Planned |
| Dynamic Programming | Saving results speeds up every recursion | A single factorial(n) call never repeats a subproblem, so nothing saved is reused | Planned |
| Greedy Algorithm | The largest coin first uses the fewest coins | Coins {1, 3, 4}, target 6: greedy uses 3 coins, the best is 2 | 2 |
| Backtracking | Taking the first safe square solves N-Queens without undoing | On a 4 × 4 board it gets stuck before placing all 4 queens | Planned |
| Round Robin | A smaller time quantum is always better | Quantum 1 with switching cost 1: about half of CPU time is lost to switching | Planned |
| Banker's Algorithm | If enough units are free, granting a request is safe | 4 units. P1 holds 1 (max 4), P2 holds 1 (max 3), 2 free. Giving P1 one more leaves 1 free while both may need 2: unsafe | Planned |
| Minimax | Choose the move with the best possible outcome | Move A can lead to 10 or 1, move B to 5 or 6. A perfect opponent makes A worth 1 and B worth 5 | Planned |
| K-Means | It always finds the best clusters | Points (0,0), (0,1), (4,0), (4,1) with starting centres (2,0), (2,1): it stops at error 16, but the best is 1 | Planned |
| Gradient Descent | A bigger step always reaches the minimum faster | f(x) = x² with step size 1.1: x becomes −1.2x each step and moves away | Planned |
| Finite State Machine | It can check brackets nested to any depth | With n states, some nesting depth beyond n cannot be tracked | Planned |
| Stack (LIFO) | A stack and a queue remove items in the same order | Add A, then B: a stack removes B first, a queue removes A first | Planned |
| Queue (FIFO) | A queue serves the most urgent job first | An urgent job added last is still served last; that needs a priority queue | Planned |

### EEE (14)

| Concept | Claim to test | Counterexample | Stage |
|---|---|---|---|
| Ohm's Law | V = 10 × I | Works at 10 Ω. At 20 Ω and 1 A, the voltage is 20 V, not 10 V | 1 |
| Kirchhoff's Current Law (KCL) | Current splits equally at a junction | 10 Ω and 20 Ω branches: the 10 Ω branch carries twice the current | 2 |
| Kirchhoff's Voltage Law (KVL) | Series resistors share voltage equally | 12 V across 1 Ω, 2 Ω and 3 Ω gives 2 V, 4 V and 6 V | 2 |
| Thevenin's Theorem | Rth is the sum of all resistances | 18 V source, 6 Ω series, 12 Ω shunt: Rth is 4 Ω, not 18 Ω | 2 |
| Norton's Theorem | IN is the current already flowing in the circuit | Same circuit: 1 A flows with no load, but the short-circuit current is 3 A | 2 |
| Superposition Theorem | Power from each source can be added | 1 A and 2 A through 1 Ω: 1 W + 4 W = 5 W, but 3 A gives 9 W | Planned |
| Maximum Power Transfer Theorem | Maximum power means maximum efficiency | At RL = Rth, only 50% of the Thevenin source's power reaches the load; a larger RL is more efficient | Planned |
| Fourier Transform | More frequency terms remove the overshoot at a jump | For a square wave, the overshoot stays near 9% of the jump (Gibbs phenomenon) | Planned |
| Laplace Transform | The final value theorem works for every signal | F(s) = 1/(s² + 1): the theorem gives 0, but sin(t) never settles | Planned |
| PID Controller | More proportional gain is always better | Discrete loop x ← x + K(1 − x): K = 0.5 settles, K = 2.5 grows without limit | Planned |
| Gauss–Seidel Method | It always converges | x + 2y = 3 and 3x + y = 4, solved in that order from (0, 0): it diverges from the solution (1, 1) | Planned |
| Nyquist Sampling Theorem | Any sampling rate can capture a signal | A 9 Hz cosine sampled at 10 Hz gives the same samples as a 1 Hz cosine | Planned |
| Boolean Algebra | NOT(A AND B) = (NOT A) AND (NOT B) | A = 1, B = 0: the left side is 1, the right side is 0 | Planned |
| Karnaugh Map | Any number of adjacent cells can form one group | 3 adjacent cells do not form one product term; group sizes must be powers of 2 | Planned |

### Mathematics (12)

| Concept | Claim to test | Counterexample | Stage |
|---|---|---|---|
| Pythagorean Theorem | a² + b² = c² for every triangle | Sides 2, 3, 4: 4 + 9 = 13, not 16 | Planned |
| Bayes' Theorem | A positive result from a 99% accurate test is 99% certain | If 1% of people have the condition, and both error rates are 1%, the probability is 50% | Planned |
| Newton–Raphson Method | It always finds a root | f(x) = x³ − 2x + 2 from x = 0: it repeats 0, 1, 0, 1 forever | 1 |
| Gaussian Elimination | Rows never need swapping | 0x + y = 1 and x + y = 2: the first pivot is 0 | Planned |
| Chain Rule | The derivative of sin(x²) is cos(x²) | At x = 1 that gives 0.540, but the true slope is 1.081 | Planned |
| L'Hôpital's Rule | It works for any fraction | (x + 1)/(x + 2) as x → 0: the rule gives 1, but the limit is 1/2 | Planned |
| Integration by Parts | The integral of a product is the product of the integrals | x · x from 0 to 1: the true value is 1/3, not 1/4 | Planned |
| Taylor Series | More terms always improve the answer | ln(1 + x) at x = 2: the true value is 1.099, but 10 terms give −64.8 | Planned |
| Fibonacci Sequence | The ratio of neighbours equals the golden ratio | 8/5 = 1.6 exactly. The ratio approaches 1.618… but never equals it | Planned |
| Mathematical Induction | A pattern that holds 40 times always holds | n² + n + 41 is prime for n = 0 to 39, but n = 40 gives 1681 = 41² | Planned |
| Central Limit Theorem | Averages of any random data become normal | Averages of Cauchy data never settle, because it has no finite variance | 2 |
| Probability Distribution | Mean and standard deviation fully describe the data | A fair ±1 coin and a standard normal both have mean 0 and SD 1, but look completely different | Planned |

### Physics (9)

| Concept | Claim to test | Counterexample | Stage |
|---|---|---|---|
| Newton's Laws of Motion | Without air, heavier objects fall faster | 1 kg and 10 kg objects fall with the same acceleration | Planned |
| Conservation of Energy | Kinetic plus potential energy is always constant | With friction this sum drops; the missing energy becomes heat | Planned |
| Conservation of Momentum | Kinetic energy is conserved in every collision | 1 kg at 2 m/s sticks to 1 kg at rest: momentum stays 2 kg·m/s, but kinetic energy falls from 2 J to 1 J | 1 |
| Hooke's Law | F = kx for any stretch | Past the proportional limit, the measured force leaves the straight line | 2 |
| Bernoulli's Principle | Faster air always has lower pressure than slower air | A free jet in still air is at about the same pressure as the air around it; the simple rule applies along one streamline | Planned |
| Archimedes' Principle | Heavy objects sink | A 1000 kg log floats and a 1 g steel ball sinks; density decides | Planned |
| Coulomb's Law | Doubling the distance halves the force | The force falls to one quarter | Planned |
| Doppler Effect | Moving the source or the observer gives the same shift | Approaching at 10% of the speed of sound: a moving source gives 1.111f, a moving observer gives 1.100f | Planned |
| Laws of Thermodynamics | An engine can turn all its heat into work | Between 500 K and 300 K, no engine can exceed 40% efficiency | Planned |

### Later ideas

Recursion, Faraday's Law, Lenz's Law, RC and RLC circuits, differentiation, integration, matrix transformations and projectile motion.

## 15. Development phases

The deadline is 18 January 2027, 4:00 PM CST, which is 19 January, 4:00 AM in Dhaka. Aim to submit on 17 January.

| Phase | Dates (Dhaka) | Work | Done when |
|---|---|---|---|
| 1 — Truth Map prototype | 1–3 Jan | Project setup, safe expression parser, Ohm's Law model and Truth Map, public GitHub repository. Show it to 5 classmates | Tests pass, the app is deployed and 5 people have tried it |
| 2 — Ohm's Law | 4–5 Jan | The complete lab, including Prove Me Wrong | V = 10 × I is disproved and V = I × R passes |
| 3 — Dijkstra | 6–8 Jan | Graph editor, step view, rule claims | Both Dijkstra tests in Section 13 pass |
| 4 — Momentum and Newton–Raphson | 9–12 Jan | The two remaining Stage 1 labs | All Stage 1 tests in Section 13 pass |
| 5 — Library and Stage 2 | 13–14 Jan | Concept library with all 55 entries, then Stage 2 labs only if time allows | Every entry opens and shows the right label |
| 6 — Student testing | 15 Jan | Watch 5 or more students use it and fix what confuses them | Main problems are fixed |
| 7 — Submission | 16–17 Jan | README, demo video, Devpost submission | Submitted |

If the schedule slips, cut in this order: Stage 2 labs, offline support, extra challenges. Never cut the Truth Map, Prove Me Wrong or testing.

## 16. Hackathon priorities

Cosmo Hacks evaluates five main categories.

- Creativity.
- Functionality.
- Technical implementation.
- Impact and theme fit.
- Presentation.

Open the video with a wrong formula and its Truth Map within the first 20 seconds. Then show that the same idea works in the other three labs. State the College+ division at the start of the 2–3 minute video.

Disclose the use of AI development tools and be ready to explain the code.

The primary demonstration should show a student constructing an incorrect mathematical hypothesis, the application generating a counterexample, and the student discovering the correct relationship through experimentation.

The project should demonstrate educational value and genuine technical implementation without requiring an AI service.

The final submission should follow the event's current rules, including requirements for the public repository, original work and demonstration video.

## 17. Instructions to Claude Code

Act as a senior software engineer, educational technology developer and scientific simulation specialist.

Before implementation:

1. Inspect the existing repository.
2. Understand the project requirements.
3. Identify technical dependencies.
4. Propose a phased implementation plan.

During implementation:

- Preserve existing working functionality.
- Work incrementally.
- Use reusable components.
- Verify mathematical calculations.
- Test features before considering them complete.
- Maintain useful documentation.
- Avoid placeholder functionality in completed features.
- Avoid unrequested changes to the project scope.
- Do not integrate AI into the application.

Start with the Phase 1 Truth Map prototype. After it has been tried by students, develop a fully functional Ohm's Law simulation that demonstrates WhyLab's complete discovery-based learning experience. Then use its reusable architecture for the other Stage 1 labs, in this order: Dijkstra's Algorithm, Conservation of Momentum, Newton–Raphson Method. Stop and report after each lab, with the exact test commands run and their results. List anything not verified separately.