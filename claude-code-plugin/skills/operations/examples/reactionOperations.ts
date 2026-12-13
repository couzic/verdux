import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { map, of, throwError } from 'rxjs'
import { configureRootVertex } from 'verdux'

// Demonstrates the "react to something" operations:
//   reaction               — map a tracked action -> a new action (1:1)
//   reaction$              — map a stream of a tracked action -> a stream of actions
//   fieldsReaction         — when picked fields change and are all loaded,
//                            dispatch an action (or null)
//   loadableFieldsReaction — when picked fields change, in any status
//                            (loading / loaded / error), dispatch an action (or null)
//   sideEffect             — run an effect on a tracked action; dispatch nothing
//
// reaction / reaction$ / fieldsReaction / loadableFieldsReaction re-dispatch
// their result back through the store; sideEffect is the escape hatch for
// effects that must NOT feed a new action (logging, analytics, imperative
// navigation).

const slice = createSlice({
   name: 'reactions',
   initialState: {
      count: 0,
      query: '',
      lastEcho: '',
      sizeBucket: '',
      searchError: ''
   },
   reducers: {
      incremented: state => {
         state.count += 1
      },
      queryChanged: (state, action: PayloadAction<string>) => {
         state.query = action.payload
      },
      echo: (state, action: PayloadAction<string>) => {
         state.lastEcho = action.payload
      },
      sizeBucketChanged: (state, action: PayloadAction<string>) => {
         state.sizeBucket = action.payload
      },
      searchFailed: (state, action: PayloadAction<string>) => {
         state.searchError = action.payload
      }
   }
})

export const reactionActions = slice.actions
const { incremented, queryChanged, echo, sizeBucketChanged, searchFailed } =
   slice.actions

// A flag the sideEffect flips, exported so a test can assert on it.
export const effectLog: string[] = []

export const reactionsVertexConfig = configureRootVertex({ slice })
   // reaction: one tracked action in, one action out
   .reaction(incremented, () => echo('incremented'))
   // reaction$: operate on the stream of the tracked action (debounce, etc.)
   .reaction$(queryChanged, action$ =>
      action$.pipe(map(({ payload }) => echo(payload)))
   )
   // fieldsReaction: fires when the picked fields change; return null to skip
   .fieldsReaction(['count'], ({ count }) =>
      count >= 3 ? sizeBucketChanged('big') : sizeBucketChanged('small')
   )
   // A loadable field, to react to its failure below.
   .loadFromFields(['query'], {
      results: ({ query }) =>
         query === 'fail' ? throwError(() => new Error('search down')) : of([query])
   })
   // loadableFieldsReaction: sees every status; here, reacts to a failed load
   .loadableFieldsReaction(['results'], picked =>
      picked.status === 'error' ? searchFailed(picked.errors[0].message) : null
   )
   // sideEffect: run an effect, dispatch nothing
   .sideEffect(incremented, () => {
      effectLog.push('increment effect')
   })
