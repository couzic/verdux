import type { BaseActionCreator } from "../util/ReduxTypes";
import type { VertexConfigImpl } from "../config/VertexConfigImpl";
import type { Reducer } from "@reduxjs/toolkit";
import type { VertexRun } from "../run/VertexRun";
import type { VertexId } from "../vertex/VertexId";

export interface GraphCoreInfo {
  /** exhaustive and sorted */
  vertexConfigs: VertexConfigImpl[];
  operationsByVertexId: Record<VertexId, [VertexRun]>;
  rootReducer: Reducer;
  vertexConfigsByClosestCommonAncestorId: Partial<Record<VertexId, VertexConfigImpl[]>>;
  /** redux-tree path (root → … → vertex) per vertex, used to re-derive a
   * vertex's redux substate from the live root state */
  reduxPathByVertexId: Record<VertexId, VertexConfigImpl[]>;
  vertexIdsInSubgraph: Record<VertexId, VertexId[]>;
  trackedActionsInSubgraph: Record<VertexId, BaseActionCreator<any, any>[]>;
  dependenciesByVertexId: Record<VertexId, Record<string, any>>; // TODO Remove ?
}
