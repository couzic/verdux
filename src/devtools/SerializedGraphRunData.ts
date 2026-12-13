import type { SerializedError } from "@reduxjs/toolkit";
import type { GraphRunData } from "../run/RunData";
import type { VertexLoadedFieldState, VertexLoadingFieldState } from "../state/VertexFieldState";
import type { VertexId } from "../vertex/VertexId";

export type SerializedGraphRunData = Omit<GraphRunData, "sideEffects" | "fieldsByVertexId"> & {
  fieldsByVertexId: Record<VertexId, Record<string, SerializedVertexFieldState>>;
};

export type SerializedVertexFieldState<Value = any> =
  | VertexLoadedFieldState<Value>
  | VertexLoadingFieldState
  | SerializedVertexErrorFieldState;

export interface SerializedVertexErrorFieldState {
  status: "error";
  errors: SerializedError[];
  value: undefined;
}
