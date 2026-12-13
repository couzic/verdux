import { createContext } from "react";
import type { Graph } from "verdux";

export const GraphContext = createContext<Graph>(undefined as any);
