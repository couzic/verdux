# verdux

#### Redux + RxJS + TypeScript = ❤️

> Model your application as a reactive, directed acyclic graph.
> A graph is composed of vertices. Hence the name (vertex + redux = verdux). Duh.

## Table of Contents

<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

- [Motivation](#motivation)
- [What is `verdux` ?](#what-is-verdux-)
- [Features](#features)
- [Examples](#examples)
- [Claude Code plugin](#claude-code-plugin)
- [DevTools (WIP)](#devtools-wip)
- [But `redux` sucks, right ?](#but-redux-sucks-right-)
- [Install](#install)
  - [Create](#create)
    - [`configureRootVertex()`](#configurerootvertex)
    - [`createGraph()`](#creategraph)
  - [Computed values (synchronous)](#computed-values-synchronous)
    - [`computeFromFields()`](#computefromfields)
    - [`computeFromFields$()` (async)](#computefromfields-async)
  - [Loading data](#loading-data)
    - [`load()`](#load)
    - [`loadFromFields()`](#loadfromfields)
    - [`loadFromFields$()` (async)](#loadfromfields-async)
    - [Loadable status & error handling](#loadable-status--error-handling)
  - [Consuming the state](#consuming-the-state)
    - [`vertex.currentState`](#vertexcurrentstate)
    - [`vertex.state$`](#vertexstate)
  - [Actions and Reactions](#actions-and-reactions)
    - [`reaction()`](#reaction)
    - [`reaction$()` (async)](#reaction-async)
    - [`fieldsReaction()`](#fieldsreaction)
    - [`loadableFieldsReaction()`](#loadablefieldsreaction)
    - [`sideEffect()`](#sideeffect)
  - [Downstream vertices](#downstream-vertices)
    - [`configureDownstreamVertex()`](#configuredownstreamvertex)
    - [`configureVertex()`](#configurevertex)
  - [Dependency injection](#dependency-injection)
    - [`withDependencies()`](#withdependencies)
    - [`injectedWith()`](#injectedwith)
- [Testing](#testing)
  - [Test Setup](#test-setup)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

## Motivation

##### After years of maintaining frontend applications, we have come to realize that :

- The human brain is naturally wired to process tree-like structures
- UI applications are most intuitively respresented as hierarchical graphs
- Asynchronicity is an essential dimension of frontend apps, and the source of most accidental complexity
- Reactive programming is just too powerful a tool not to use

## What is `verdux` ?

##### `verdux` is a state management + asynchronous orchestration library that :

- Models UI application state as a flow of data streaming through a directed acyclic graph
- Allows better separation of concern, each vertex in the graph is self-contained and self-sufficient
- Is designed from the ground up to provide maximum type safety
- Embraces asynchronicity in its core using the power of `RxJS`
- Reduces accidental complexity for most typical front UI cases
- Prevents unnecessary re-rendering, without any manual memoization

## Features

- Integration with vanilla `redux` and `redux-toolkit`
- Declarative data fetching supporting cascade loading
- Automatic refetching and error propagation
- Epics, just like [`redux-observable`](https://github.com/redux-observable/redux-observable), our favorite redux middleware
- Some other cool stuff

## Examples

https://github.com/couzic/verdux-examples

## Claude Code plugin

`verdux` ships a [Claude Code](https://code.claude.com) plugin with React-focused
skills — graph design, dependency injection, operations, React integration, and
testing. Install it from the `couzic` marketplace:

```
/plugin marketplace add couzic/claude-marketplace
/plugin install verdux@couzic
```

The skills trigger automatically when you ask Claude about verdux.

## DevTools (WIP)

![DevTools screenshot](doc/devtools.png)

## But `redux` sucks, right ?

A lot of people have complained about `redux`, some with good reason. Many have been drawn to other state management solutions.

> Don't throw the baby with the bathwater.

Although we agree there must be a better way than classical `redux`, we are not willing to sacrifice all of the `redux` goodness you've heard so much about.

> Making redux great again !

## Install

```bash
npm install verdux @reduxjs/toolkit rxjs
```

### Create

#### `configureRootVertex()`

Create a root vertex configuration. Only one by graph.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { configureRootVertex } from 'verdux'

// Just a regular redux-toolkit slice
const slice = createSlice({
   name: 'root',
   initialState: {},
   reducers: {}
})

const rootVertexConfig = configureRootVertex({ slice })
```

#### `createGraph()`

Create a graph with vertex configurations.

```ts
import { createGraph } from 'verdux'
import { userVertex } from './userVertex'
import { todosVertex } from './todosVertex'

const appGraph = createGraph({
   vertices: [rootVertexConfig]
})

const rootVertex = appGraph.getVertexInstance(rootVertexConfig)
```

**Options**

- `vertices` — the vertex configurations that make up the graph.
- `logger` (optional) — a sink for verdux's internal diagnostics (the `[verdux] …
  threw` messages emitted when a reaction/sideEffect/fieldsReaction/loadableFieldsReaction callback
  throws,
  or when the graph fails fast). Any object with an `error(message, error?)` method
  satisfies it — including `console` (the default), `winston`, or `pino`. Every
  method is optional and falls back to the matching `console` method, so a partial
  logger is fine.

```ts
const appGraph = createGraph({
   vertices: [rootVertexConfig],
   logger: { error: (message, error) => myLogger.error(message, error) }
})
```

### Computed values (synchronous)

#### `computeFromFields()`

Compute derived values from vertex fields.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { configureRootVertex } from 'verdux'

const userVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'user',
      initialState: {
         firstName: 'John',
         lastName: 'Doe'
      },
      reducers: {}
   })
}).computeFromFields(['firstName', 'lastName'], {
   fullName: ({ firstName, lastName }) => `${firstName} ${lastName}`
})
```

#### `computeFromFields$()` (async)

The asynchronous sibling of `computeFromFields()`. Each computer receives an
**Observable** of the picked fields and returns an **Observable** of the computed
value, so you can apply any RxJS operator (debounce, throttle, `combineLatest`, …).

```ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { debounceTime, map } from 'rxjs'
import { configureRootVertex } from 'verdux'

const searchVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'search',
      initialState: {
         query: ''
      },
      reducers: {
         queryChanged: (state, action: PayloadAction<string>) => {
            state.query = action.payload
         }
      }
   })
}).computeFromFields$(['query'], {
   debouncedQuery: query$ =>
      query$.pipe(
         debounceTime(300),
         map(({ query }) => query.trim())
      )
})
```

### Loading data

#### `load()`

Immediately initialize loaded data.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { ajax } from 'rxjs/ajax'
import { configureRootVertex } from 'verdux'

const todosVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'todos',
      initialState: {},
      reducers: {}
   })
}).load({
   items: ajax.getJSON(`https://www.base.url/todos`)
})
```

#### `loadFromFields()`

Load data based on vertex fields.

```ts
const todoVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'todo',
      initialState: {
         id: '123'
      },
      reducers: {}
   })
}).loadFromFields(['id'], {
   details: ({ id }) => ajax.getJSON(`https://www.base.url/todos/${id}`)
})
```

#### `loadFromFields$()` (async)

The asynchronous sibling of `loadFromFields()`. Each loader receives an
**Observable** of the picked fields instead of a single snapshot, so you control how
overlapping inputs are handled — `switchMap` cancels the in-flight request when the
input changes again before it resolves.

```ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { debounceTime, switchMap } from 'rxjs'
import { ajax } from 'rxjs/ajax'
import { configureRootVertex } from 'verdux'

const todoVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'todo',
      initialState: {
         id: '123'
      },
      reducers: {
         idChanged: (state, action: PayloadAction<string>) => {
            state.id = action.payload
         }
      }
   })
}).loadFromFields$(['id'], {
   details: id$ =>
      id$.pipe(
         debounceTime(300),
         switchMap(({ id }) => ajax.getJSON(`https://www.base.url/todos/${id}`))
      )
})
```

#### Loadable status & error handling

`load()` and `loadFromFields()` produce **loadable** fields. Each carries a
`status` of `'loading' | 'loaded' | 'error'` alongside its `value`, readable
through `vertex.currentLoadableState`:

```ts
const todoVertex = appGraph.getVertexInstance(todoVertexConfig)
const { status, value, errors } = todoVertex.currentLoadableState.fields.details
```

If a loader's observable errors, **only that field** goes to `status: 'error'`
(with the error captured in `errors`) — the vertex and its other fields stay
alive. `loadFromFields()` rebuilds its loader on every input change, so a later
run that succeeds restores the field to `'loaded'`.

### Consuming the state

#### `vertex.currentState`

Synchronous read of vertex current state.

```ts
const todoVertex = appGraph.getVertexInstance(todoVertexConfig)
console.log(todoVertex.currentState.id) // '123'
```

#### `vertex.state$`

Observable state

```ts
const todoVertex = appGraph.getVertexInstance(todoVertexConfig)
todoVertex.state$.subscribe(state => {
   console.log(state.details) // Logs the return from AJAX call
})
```

### Actions and Reactions

#### `reaction()`

Dispatch an action in reaction to another action.

```ts
const slice = createSlice({
   name: 'counter',
   initialState: {
      count: 0
   },
   reducers: {
      buttonClicked: () => {},
      increment: state => {
         state.count++
      }
   }
})

const { buttonClicked, increment } = slice.actions

export const counterVertexConfig = configureRootVertex({
   slice
}).reaction(buttonClicked, () => increment())
```

#### `reaction$()` (async)

Handle asynchronous reactions with RxJS.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { map, pipe, throttleTime } from 'rxjs'
import { configureRootVertex } from 'verdux'

const slice = createSlice({
   name: 'counter',
   initialState: {
      count: 0
   },
   reducers: {
      buttonClicked: () => {},
      increment: state => {
         state.count++
      }
   }
})

const { buttonClicked, increment } = slice.actions

export const counterVertexConfig = configureRootVertex({
   slice
}).reaction$(
   buttonClicked,
   pipe(
      throttleTime(500),
      map(() => increment())
   )
)
```

#### `fieldsReaction()`

React to **field changes** rather than to an action: when the listed fields
change, the mapper runs and the action it returns is dispatched. Return `null`
to dispatch nothing. The mapper does not run on the initial run itself; a field
still loading at the initial run becomes `loaded` after it, which counts as a
change — with a synchronous loader (`of(...)`), during graph creation.

The mapper runs only when every listed field is loaded, and only when the
listed values differ (`!==`) from those of its last run. It receives those
values with their loaded types and, as a second argument, the whole vertex's
loadable state. Over a reload it runs at most once, with the new values, and not
at all when the reload yields the same values.

```ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { configureRootVertex } from 'verdux'

const slice = createSlice({
   name: 'user',
   initialState: {
      name: 'John',
      nameLength: 0
   },
   reducers: {
      setName: (state, action: PayloadAction<string>) => {
         state.name = action.payload
      },
      setNameLength: (state, action: PayloadAction<number>) => {
         state.nameLength = action.payload
      }
   }
})

const { setNameLength } = slice.actions

export const userVertexConfig = configureRootVertex({
   slice
}).fieldsReaction(['name'], ({ name }) => setNameLength(name.length))
```

#### `loadableFieldsReaction()`

The low-level form of `fieldsReaction()`: the mapper runs on every change of a
listed field, status changes included, and receives the listed fields' loadable
state — `status` (`'loading' | 'loaded' | 'error'`), `state`, `errors`,
`fields`. A reload runs it once in `loading` (loadable values `undefined`) and
again in `loaded`; checking `status === 'loaded'` narrows `state` to the loaded
types. Use it to react to a status, such as a failed load:

```ts
configureRootVertex({ slice })
   .loadFromFields(['query'], { results: ({ query }) => search(query) })
   .loadableFieldsReaction(['results'], picked =>
      picked.status === 'error' ? searchFailed(picked.errors[0].message) : null
   )
```

#### `sideEffect()`

Declare side effects to be synchronously executed in response to actions.

```ts
const slice = createSlice({
   name: 'analytics',
   initialState: {
      events: []
   },
   reducers: {
      trackEvent: (state, action) => {
         state.events.push(action.payload)
      }
   }
})

export const analyticsVertexConfig = configureRootVertex({
   slice
}).sideEffect(slice.actions.trackEvent, action => {
   trackingApi.sendEvent(action.payload)
})
```

### Downstream vertices

A graph is more than one root vertex. A **downstream** vertex owns its own slice
and pulls selected fields from its parent(s), forming the directed acyclic graph
at the heart of `verdux`. Every vertex config — root or downstream — must be passed
to `createGraph({ vertices: [...] })`.

#### `configureDownstreamVertex()`

Wire a child onto a parent. List the parent fields the child depends on in
`upstreamFields`: those fields become readable on the child, and the child's
subgraph re-runs whenever one of them changes. Omit `upstreamFields` and parent
changes won't reach the child.

```ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { ajax } from 'rxjs/ajax'
import { configureRootVertex } from 'verdux'

const rootVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'root',
      initialState: {
         userId: '123'
      },
      reducers: {
         userIdChanged: (state, action: PayloadAction<string>) => {
            state.userId = action.payload
         }
      }
   })
})

export const profileVertexConfig = rootVertexConfig.configureDownstreamVertex({
   slice: createSlice({
      name: 'profile',
      initialState: {},
      reducers: {}
   }),
   // Pull `userId` from the parent — it is now a field on this vertex, usable in
   // any operation, and a change to it re-runs this subgraph.
   upstreamFields: ['userId']
}).loadFromFields(['userId'], {
   profile: ({ userId }) => ajax.getJSON(`https://www.base.url/users/${userId}`)
})
```

#### `configureVertex()`

When a vertex has **more than one** upstream (a true DAG, not a tree), build it
with `configureVertex` and declare each parent via `addUpstreamVertex(config, {
fields })`.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { configureRootVertex, configureVertex } from 'verdux'

const rootVertexConfig = configureRootVertex({
   slice: createSlice({ name: 'root', initialState: {}, reducers: {} })
})

const userVertexConfig = rootVertexConfig.configureDownstreamVertex({
   slice: createSlice({
      name: 'user',
      initialState: { name: 'John' },
      reducers: {}
   })
})

const cartVertexConfig = rootVertexConfig.configureDownstreamVertex({
   slice: createSlice({
      name: 'cart',
      initialState: { itemCount: 0 },
      reducers: {}
   })
})

// Pulls `name` from one parent and `itemCount` from another.
export const summaryVertexConfig = configureVertex(
   { slice: createSlice({ name: 'summary', initialState: {}, reducers: {} }) },
   builder =>
      builder
         .addUpstreamVertex(userVertexConfig, { fields: ['name'] })
         .addUpstreamVertex(cartVertexConfig, { fields: ['itemCount'] })
).computeFromFields(['name', 'itemCount'], {
   summary: ({ name, itemCount }) => `${name} has ${itemCount} item(s)`
})
```

### Dependency injection

Instead of importing services directly, a vertex declares its dependencies as
**factories** and receives the resolved instances at graph-creation time. This is
what makes a vertex testable — the same config runs against real services in
production and fakes in tests.

#### `withDependencies()`

Declare dependencies on the config, then consume them: the callback receives the
resolved instances plus a `vertex` you chain operations onto. Everything inside
uses injected services rather than hardcoded imports.

```ts
import { createSlice } from '@reduxjs/toolkit'
import { configureRootVertex } from 'verdux'
import { createApiClient } from './apiClient'

export const userVertexConfig = configureRootVertex({
   slice: createSlice({
      name: 'user',
      initialState: {
         id: '123'
      },
      reducers: {}
   }),
   dependencies: {
      // A factory: an arrow returning the service instance.
      apiClient: createApiClient
   }
}).withDependencies(({ apiClient }, vertex) =>
   vertex.loadFromFields(['id'], {
      details: ({ id }) => apiClient.getUser(id)
   })
)
```

A downstream vertex derives its own dependencies from its parent's via the
`dependencies` option of `configureDownstreamVertex()`, so injected services flow
down the graph.

#### `injectedWith()`

Swap a vertex's real dependencies for fakes — most often in tests — without
touching the config. It takes a partial dependency object; anything omitted keeps
its declared factory. Pass the wrapped config to `createGraph`.

```ts
const graph = createGraph({
   vertices: [userVertexConfig.injectedWith({ apiClient: fakeApiClient })]
})
```

Injected dependencies are inherited by downstream vertices, so injecting once at
the root is enough to stub a service for the whole subgraph.

## Testing

> Testing an action creator, a reducer and a selector in isolation.

![Man in three pieces. Legs running in place. Torso doing push-ups. Head reading.](https://cdn-images-1.medium.com/max/1600/0*eCs8GoVZVksoQtQx.gif)

> "Looks like it’s working !"

Testing in `redux` usually implies testing in isolation the pieces that together form the application's state management system. It seems reasonable, since they are supposed to be pure functions.

Testing in `verdux` follows a different approach. A vertex is to be considered a cohesive **unit** of functionality. We want to **test it as a whole**, by interacting with it like the UI component would. We do not want to test its internal implementation details.

### Test Setup

Each test should run in isolation, therefore we need to create a new graph for each test.

```ts
describe('Counter Vertex', () => {
   let graph: Graph
   let counterVertex: Vertex<typeof counterVertexConfig>
   beforeEach(() => {
      graph = createGraph({
         vertices: [counterVertexConfig]
      })
      counterVertex = graph.getVertexInstance(counterVertexConfig)
   })

   it('should increment counter', () => {
      // Most tests should limit themselves to dispatching actions and verifying that the state has correctly updated.
      graph.dispatch(counterActions.increment())
      expect(counterVertex.currentState.count).to.equal(1)
   })
})
```
