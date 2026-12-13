import { createSlice } from '@reduxjs/toolkit'
import { of } from 'rxjs'
import { configureRootVertex } from '../config/configureRootVertex'

// The `loadableFieldsReaction` mapper receives the picked loadable state: a
// loadable field (or one computed from a mix of loadable and plain fields) is
// typed `value | undefined` until `status` is checked, and plain after. Never
// called — its sole purpose is to be type-checked. Each `@ts-expect-error` goes
// red as TS2578 ("unused directive") if the type is too loose and the access
// compiles.
export function _loadableFieldsReactionPickedTypeProbe() {
   const root = configureRootVertex({
      slice: createSlice({
         name: 'root',
         initialState: { name: 'Bob' },
         reducers: {}
      })
   })
      .load({ data: of({ n: 1 }) })
      .computeFromFields(['data', 'name'], {
         mixed: ({ data, name }) => [name, data.n]
      })

   root.loadableFieldsReaction(['name', 'data', 'mixed'], picked => {
      // Non-loadable slice field: always present, must stay non-undefined.
      picked.state.name.toUpperCase()
      // @ts-expect-error loadable field is `undefined` when loading/error
      picked.state.data.n
      // @ts-expect-error computed from a loadable field: `undefined` too
      picked.state.mixed.length
      if (picked.status === 'loaded') {
         picked.state.data.n
         picked.state.mixed.length
      }
      return null
   })
}
