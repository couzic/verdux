import type { Observable } from "rxjs";
import type { VertexRunData } from "./RunData";

export type VertexRun = (data$: Observable<VertexRunData>) => Observable<VertexRunData>;
