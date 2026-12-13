import { VertexFieldsDefinition } from './VertexFieldsDefinition'

// `true` as soon as at least one of the fields is loadable.
export type HasLoadable<Fields extends VertexFieldsDefinition> =
   true extends {
      [K in keyof Fields]: Fields[K]['loadable']
   }[keyof Fields]
      ? true
      : false
