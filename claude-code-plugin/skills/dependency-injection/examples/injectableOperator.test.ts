import { beforeEach, describe, expect, it } from "vitest";
import { map } from "rxjs";
import type { Graph, Vertex } from "verdux";
import { createGraph } from "verdux";
import type { Time } from "./injectableOperator";
import { rootVertexConfig, searchActions, searchVertexConfig } from "./injectableOperator";

// Injecting an identity operator in place of `debounceTime` makes the debounced
// `results` field resolve synchronously, so the test reads dispatch → assert
// with no timers. This is the concrete answer to "how do I test a debounced
// field" — you don't fake time, you inject past it.

describe("injectable operator (testable debounce)", () => {
  let graph: Graph;
  let vertex: Vertex<typeof searchVertexConfig>;

  beforeEach(() => {
    const passThroughTime: Time = { debounce: () => map((value) => value) };
    graph = createGraph({
      vertices: [rootVertexConfig.injectedWith({ time: passThroughTime }), searchVertexConfig],
    });
    vertex = graph.getVertexInstance(searchVertexConfig);
  });

  it("loads results synchronously when debounce is identity", () => {
    graph.dispatch(searchActions.queryChanged("pikachu"));
    expect(vertex.currentLoadableState.status).toBe("loaded");
    expect(vertex.currentState.results).toStrictEqual(["result for pikachu"]);
  });

  it("clears results to the empty sentinel when the query is blanked", () => {
    graph.dispatch(searchActions.queryChanged("pikachu"));
    expect(vertex.currentState.results).toStrictEqual(["result for pikachu"]);

    graph.dispatch(searchActions.queryChanged("   "));
    expect(vertex.currentState.results).toStrictEqual([]);
  });
});
