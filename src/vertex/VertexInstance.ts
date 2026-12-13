import type { Observable } from "rxjs";
import type { VertexFieldsDefinition } from "../config/VertexFieldsDefinition";
import type { PickedLoadableVertexState } from "../state/PickedLoadableVertexState";
import type { VertexLoadableState } from "../state/VertexLoadableState";
import type { VertexState } from "../state/VertexState";
import type { VertexId } from "./VertexId";

export interface VertexInstance<
  Fields extends VertexFieldsDefinition,
  Dependencies extends Record<string, any>,
> {
  readonly name: string;
  readonly id: VertexId;
  readonly currentState: {
    [K in keyof VertexState<Fields>]: VertexState<Fields>[K];
  };
  readonly state$: Observable<{
    [K in keyof VertexState<Fields>]: VertexState<Fields>[K];
  }>;
  readonly currentLoadableState: VertexLoadableState<Fields>;
  readonly loadableState$: Observable<VertexLoadableState<Fields>>;
  readonly dependencies: Dependencies;
  pick<K extends keyof Fields>(fields: K[]): Observable<PickedLoadableVertexState<Fields, K>>;
}
