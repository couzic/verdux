import { createSlice } from '@reduxjs/toolkit'
import { of } from 'rxjs'
import { createGraph } from '../graph/createGraph'
import { configureRootVertex } from './configureRootVertex'

// A field computed from a mix of loadable and non-loadable fields is loadable:
// it is `undefined` while any loadable input is loading or in error. Never
// called — its sole purpose is to be type-checked. Each `@ts-expect-error`
// goes red as TS2578 ("unused directive") if the computed field is typed as
// always present.
export function _mixedLoadableComputedTypeProbe() {
   const config = configureRootVertex({
      slice: createSlice({
         name: 'root',
         initialState: { factor: 2 },
         reducers: {}
      })
   })
      .load({ count: of(1) })
      .computeFromFields(['count', 'factor'], {
         product: ({ count, factor }) => count * factor
      })
      .computeFromFields$(['count', 'factor'], {
         product$: fields$ => fields$
      })
      .computeFromFields(['factor'], {
         double: ({ factor }) => factor * 2
      })
   const { currentState } = createGraph({ vertices: [config] }).getVertexInstance(
      config
   )
   // @ts-expect-error loadable input in the mix: `undefined` while loading
   currentState.product.toFixed()
   // @ts-expect-error loadable input in the mix: `undefined` while loading
   currentState.product$.factor
   // Only non-loadable inputs: always present.
   currentState.double.toFixed()
}
