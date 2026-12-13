import { map } from 'rxjs'
import { VerduxLogger, reportError } from '../graph/VerduxLogger'
import { VertexRun } from '../run/VertexRun'
import { LazyVertexLoadableState } from '../state/LazyVertexLoadableState'
import { pickFields } from '../state/pickFields'
import { toVertexLoadableState } from '../state/toVertexLoadableState'

// Runs the mapper only when every tracked field is loaded and the tracked
// values differ (`!==`) from those of the mapper's last run — or, before any
// run, from those of the initial run. A reload (loaded → loading → loaded)
// therefore runs it at most once, and not at all when it yields identical
// values. A change made while a tracked field is loading is picked up when the
// load completes, since that completion is itself a tracked change.
export const fieldsReaction =
   (fields: string[], mapper: any, logger?: VerduxLogger): VertexRun =>
   data$ => {
      let lastValues: Record<string, any> | undefined = undefined
      const valuesChanged = (values: Record<string, any>) =>
         lastValues === undefined ||
         fields.some(field => values[field] !== lastValues![field])
      return data$.pipe(
         map(data => {
            if (
               !data.initialRun &&
               !fields.some(field => data.changedFields[field])
            ) {
               return data
            }
            const picked = toVertexLoadableState(pickFields(fields, data.fields))
            if (picked.status !== 'loaded') return data
            if (data.initialRun) {
               lastValues = picked.state
               return data
            }
            if (!valuesChanged(picked.state)) return data
            lastValues = picked.state
            const loadableState = new LazyVertexLoadableState(data.fields)
            try {
               const reaction = mapper(picked.state, loadableState)
               if (reaction === null) {
                  return data
               }
               // TODO check if mapper output is a valid reaction
               return {
                  ...data,
                  fieldsReactions: [...data.fieldsReactions, reaction]
               }
            } catch (e: any) {
               reportError(
                  logger,
                  `[verdux] fieldsReaction on fields [${fields.join(', ')}] threw an error. ` +
                     'The graph stays alive; future field changes will still be processed.',
                  e
               )
               return data
            }
         })
      )
   }
