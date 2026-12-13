import type { VertexFieldsDefinition } from "../config/VertexFieldsDefinition";
import type { VertexChangedFields, VertexFields } from "../run/VertexFields";
import type { VertexInstance } from "./VertexInstance";

export interface InternalVertexInstance<
  Fields extends VertexFieldsDefinition,
  Dependencies extends Record<string, any>,
> extends VertexInstance<Fields, Dependencies> {
  __pushFields(fields: VertexFields, changedFields: VertexChangedFields | undefined): void;
}
