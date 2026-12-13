import { PayloadAction, createSlice } from '@reduxjs/toolkit'
import { expect } from 'chai'
import { Subject } from 'rxjs'
import { configureRootVertex } from '../config/configureRootVertex'
import { createGraph } from '../graph/createGraph'

// The fieldsReaction mapper only runs once every tracked field is loaded, and
// only when the tracked values differ from those of its last run. A reload
// (loaded → loading → loaded) therefore runs it at most once, with the new
// values, and not at all when they are identical.
describe('fieldsReaction on a full graph', () => {
   const makeGraph = () => {
      const slice = createSlice({
         name: 'root',
         initialState: { id: 1, label: 'a' },
         reducers: {
            setId: (s, a: PayloadAction<number>) => {
               s.id = a.payload
            },
            setLabel: (s, a: PayloadAction<string>) => {
               s.label = a.payload
            }
         }
      })
      const results: Record<number, Subject<string>> = {}
      const calls: Array<{ data: string; label: string }> = []
      const config = configureRootVertex({ slice })
         .loadFromFields(['id'], {
            data: ({ id }) => (results[id] = new Subject<string>())
         })
         .fieldsReaction(['data', 'label'], ({ data, label }) => {
            calls.push({ data, label })
            return null
         })
      const graph = createGraph({ vertices: [config] })
      return { graph, slice, results, calls }
   }

   it('runs only with loaded values on a reload', () => {
      const { graph, slice, results, calls } = makeGraph()
      results[1].next('one')
      graph.dispatch(slice.actions.setId(2))
      results[2].next('two')
      expect(calls).to.deep.equal([
         { data: 'one', label: 'a' },
         { data: 'two', label: 'a' }
      ])
   })

   it('does not run when a reload yields identical values', () => {
      const { graph, slice, results, calls } = makeGraph()
      results[1].next('same')
      graph.dispatch(slice.actions.setId(2))
      results[2].next('same')
      expect(calls).to.deep.equal([{ data: 'same', label: 'a' }])
   })

   it('defers a change made while loading until the load completes', () => {
      const { graph, slice, results, calls } = makeGraph()
      results[1].next('one')
      graph.dispatch(slice.actions.setId(2))
      graph.dispatch(slice.actions.setLabel('b'))
      expect(calls).to.deep.equal([{ data: 'one', label: 'a' }])
      results[2].next('two')
      expect(calls).to.deep.equal([
         { data: 'one', label: 'a' },
         { data: 'two', label: 'b' }
      ])
   })

   it('does not run on error', () => {
      const { graph, slice, results, calls } = makeGraph()
      results[1].error(new Error('boom'))
      expect(calls).to.deep.equal([])
      graph.dispatch(slice.actions.setId(2))
      results[2].next('two')
      expect(calls).to.deep.equal([{ data: 'two', label: 'a' }])
   })
})
