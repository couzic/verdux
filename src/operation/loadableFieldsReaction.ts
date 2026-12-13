import { map } from 'rxjs'
import { VerduxLogger, reportError } from '../graph/VerduxLogger'
import { VertexRun } from '../run/VertexRun'
import { LazyVertexLoadableState } from '../state/LazyVertexLoadableState'
import { pickFields } from '../state/pickFields'
import { toVertexLoadableState } from '../state/toVertexLoadableState'

export const loadableFieldsReaction = (
   fields: string[],
   mapper: any,
   logger?: VerduxLogger
): VertexRun =>
   map(data => {
      if (data.initialRun || !fields.some(field => data.changedFields[field])) {
         return data
      }
      const picked = toVertexLoadableState(pickFields(fields, data.fields))
      const loadableState = new LazyVertexLoadableState(data.fields)
      try {
         const reaction = mapper(picked, loadableState)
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
            `[verdux] loadableFieldsReaction on fields [${fields.join(', ')}] threw an error. ` +
               'The graph stays alive; future field changes will still be processed.',
            e
         )
         return data
      }
   })
