import { PayloadAction, createSlice } from '@reduxjs/toolkit'
import { expect } from 'chai'
import { Subject } from 'rxjs'
import { configureRootVertex } from '../config/configureRootVertex'
import { createGraph } from '../graph/createGraph'
import { makeLogger } from '../test/makeLogger'

// The loadableFieldsReaction mapper receives the loadable state of its tracked
// fields, discriminated by `status`. A reload goes through `loading` before
// `loaded`: the mapper sees both, and only a status check tells them apart.
describe('loadableFieldsReaction on a full graph', () => {
   const makeGraph = () => {
      const { logger, logged } = makeLogger()
      const slice = createSlice({
         name: 'root',
         initialState: { id: 1, received: [] as string[], failures: 0 },
         reducers: {
            setId: (s, a: PayloadAction<number>) => {
               s.id = a.payload
            },
            received: (s, a: PayloadAction<string>) => {
               s.received.push(a.payload)
            },
            failed: s => {
               s.failures++
            }
         }
      })
      const { received, failed } = slice.actions
      const results: Record<number, Subject<string>> = {}
      const statuses: string[] = []
      const config = configureRootVertex({ slice })
         .loadFromFields(['id'], {
            data: ({ id }) => (results[id] = new Subject<string>())
         })
         .loadableFieldsReaction(['data'], picked => {
            statuses.push(picked.status)
            if (picked.state.data === 'boom') throw new Error('mapper exploded')
            if (picked.status === 'loaded') return received(picked.state.data)
            if (picked.status === 'error') return failed()
            return null
         })
      const graph = createGraph({ vertices: [config], logger })
      return {
         graph,
         slice,
         results,
         statuses,
         logged,
         vertex: graph.getVertexInstance(config)
      }
   }

   it('passes loading then loaded on a reload, and dispatches once', () => {
      const { graph, slice, results, statuses, vertex } = makeGraph()
      results[1].next('one')
      graph.dispatch(slice.actions.setId(2))
      results[2].next('two')
      expect(statuses).to.deep.equal(['loaded', 'loading', 'loaded'])
      expect(vertex.currentState.received).to.deep.equal(['one', 'two'])
   })

   it('passes error with its errors, so the mapper can react to it', () => {
      const { graph, slice, results, statuses, vertex } = makeGraph()
      results[1].error(new Error('boom'))
      expect(statuses).to.deep.equal(['error'])
      expect(vertex.currentState.failures).to.equal(1)
      graph.dispatch(slice.actions.setId(2))
      results[2].next('two')
      expect(vertex.currentState.received).to.deep.equal(['two'])
   })

   it('logs a throwing mapper and keeps the graph alive', () => {
      const { graph, slice, results, vertex, logged } = makeGraph()
      results[1].next('boom')
      expect(logged('loadableFieldsReaction on fields [data]')).to.equal(true)
      graph.dispatch(slice.actions.setId(2))
      results[2].next('two')
      expect(vertex.currentState.received).to.deep.equal(['two'])
   })
})
