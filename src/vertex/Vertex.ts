import type { VertexConfig } from "../config/VertexConfig";
import type { VertexInstance } from "./VertexInstance";

export type Vertex<Config extends VertexConfig<any>> =
  Config extends VertexConfig<infer Type, infer Dependencies>
    ? VertexInstance<Type, Dependencies>
    : never;
