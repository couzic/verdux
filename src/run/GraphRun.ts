import type { Observable } from "rxjs";
import type { GraphRunData } from "./RunData";

export type GraphRun = (data$: Observable<GraphRunData>) => Observable<GraphRunData>;
