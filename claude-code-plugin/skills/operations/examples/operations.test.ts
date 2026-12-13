import { beforeEach, describe, expect, it } from "vitest";
import { createGraph } from "verdux";
import { computeActions, computeAndLoadVertexConfig } from "./computeAndLoadOperations";
import { effectLog, reactionActions, reactionsVertexConfig } from "./reactionOperations";

// Runnable verification for the operations reference. Builds a real graph,
// dispatches actions, and asserts on the resulting fields.

describe("compute & load operations", () => {
  it("produces derived and loaded fields, and updates them on dispatch", () => {
    const graph = createGraph({ vertices: [computeAndLoadVertexConfig] });
    const vertex = graph.getVertexInstance(computeAndLoadVertexConfig);

    expect(vertex.currentState.doubled).toBe(0);
    expect(vertex.currentState.tripled).toBe(0);
    expect(vertex.currentState.greeting).toBe("hello");
    expect(vertex.currentState.countLabel).toBe("count=0");
    expect(vertex.currentState.upperQuery).toBe("");

    graph.dispatch(computeActions.incremented());
    expect(vertex.currentState.doubled).toBe(2);
    expect(vertex.currentState.tripled).toBe(3);
    expect(vertex.currentState.countLabel).toBe("count=1");

    graph.dispatch(computeActions.queryChanged("abc"));
    expect(vertex.currentState.upperQuery).toBe("ABC");
  });
});

describe("reaction & side-effect operations", () => {
  beforeEach(() => {
    effectLog.length = 0;
  });

  it("reaction maps an action to another action", () => {
    const graph = createGraph({ vertices: [reactionsVertexConfig] });
    const vertex = graph.getVertexInstance(reactionsVertexConfig);
    graph.dispatch(reactionActions.incremented());
    expect(vertex.currentState.lastEcho).toBe("incremented");
  });

  it("reaction$ maps a stream of an action to a stream of actions", () => {
    const graph = createGraph({ vertices: [reactionsVertexConfig] });
    const vertex = graph.getVertexInstance(reactionsVertexConfig);
    graph.dispatch(reactionActions.queryChanged("hey"));
    expect(vertex.currentState.lastEcho).toBe("hey");
  });

  it("fieldsReaction dispatches when a picked field changes", () => {
    const graph = createGraph({ vertices: [reactionsVertexConfig] });
    const vertex = graph.getVertexInstance(reactionsVertexConfig);
    graph.dispatch(reactionActions.incremented());
    expect(vertex.currentState.sizeBucket).toBe("small");
    graph.dispatch(reactionActions.incremented());
    graph.dispatch(reactionActions.incremented());
    expect(vertex.currentState.count).toBe(3);
    expect(vertex.currentState.sizeBucket).toBe("big");
  });

  it("loadableFieldsReaction reacts to a failed load", () => {
    const graph = createGraph({ vertices: [reactionsVertexConfig] });
    const vertex = graph.getVertexInstance(reactionsVertexConfig);
    graph.dispatch(reactionActions.queryChanged("fail"));
    expect(vertex.currentState.searchError).toBe("search down");
  });

  it("sideEffect runs without dispatching", () => {
    const graph = createGraph({ vertices: [reactionsVertexConfig] });
    graph.dispatch(reactionActions.incremented());
    expect(effectLog).toStrictEqual(["increment effect"]);
  });
});
