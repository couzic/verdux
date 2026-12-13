import type { UnknownAction } from "@reduxjs/toolkit";
import type { VertexConfig } from "../config/VertexConfig";
import type { VertexFieldsDefinition } from "../config/VertexFieldsDefinition";
import type { VertexInstance } from "../vertex/VertexInstance";

export interface Graph {
  getVertexInstance<
    Fields extends VertexFieldsDefinition,
    Dependencies extends Record<string, any>,
  >(
    vertexConfig: VertexConfig<Fields, Dependencies>,
  ): VertexInstance<Fields, Dependencies>;
  dispatch(action: UnknownAction): void;
}
