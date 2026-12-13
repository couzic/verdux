import type { GraphRunData } from "../run/RunData";
import type { SerializedGraphRunData } from "./SerializedGraphRunData";
import type { SerializedGraphStructure } from "./SerializedGraphStructure";

export interface VerduxDevTools {
  sendGraphStructure: (graphStructure: SerializedGraphStructure) => void;
  sendGraphRunOutput: (graphRunOutput: GraphRunData) => void;
  provideForceGraphRunOutput(forceGraphRunOutput: (runOutput: GraphRunData) => void): void;
  provideSerializeGraphRunData(
    serializeGraphRunData: (runData: GraphRunData) => SerializedGraphRunData,
  ): void;
}
