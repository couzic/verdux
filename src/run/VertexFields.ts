import type { VertexFieldState } from "../state/VertexFieldState";

export type VertexFields = Record<string, VertexFieldState>;

export type VertexChangedFields = Record<string, true>;
