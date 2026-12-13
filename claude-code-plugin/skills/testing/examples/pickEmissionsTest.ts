// SNIPPET — the cross-skill import paths below are illustrative. Adjust
// imports to match your project's layout.
import { beforeEach, describe, expect, it } from "vitest";
import { of, Subject } from "rxjs";
import type { Graph, Vertex } from "verdux";
import { createGraph } from "verdux";
import type { ApiClient } from "../../dependency-injection/examples/rootWithDeps";
import { rootVertexConfig } from "../../dependency-injection/examples/rootWithDeps";
import { productPageVertexConfig } from "../../dependency-injection/examples/withDependenciesChain";

// Rerender-minimization test: subscribe to vertex.pick([...]) and count
// emissions. pick() only emits when a listed field actually changes, so if
// an unrelated action bumps emissions, you have a regression.

describe("productPageVertex pick() emissions", () => {
  let graph: Graph;
  let vertex: Vertex<typeof productPageVertexConfig>;
  let productLoad$: Subject<{ id: string; name: string } | null>;

  beforeEach(() => {
    productLoad$ = new Subject();
    const fakeApiClient: Partial<ApiClient> = {
      getProduct: () => productLoad$.asObservable(),
      listProducts: () => of<unknown[]>([]),
    };
    graph = createGraph({
      vertices: [
        rootVertexConfig.injectedWith({
          apiClient: fakeApiClient as ApiClient,
        }),
        productPageVertexConfig,
      ],
    });
    vertex = graph.getVertexInstance(productPageVertexConfig);
  });

  it("emits once on initial load, again only when the picked field changes", () => {
    let emissions = 0;
    vertex.pick(["product"]).subscribe(() => emissions++);
    expect(emissions).toBe(1); // initial emission

    productLoad$.next({ id: "abc", name: "Widget" });
    expect(emissions).toBe(2); // product changed

    // Dispatch an action that changes a different vertex or unrelated
    // flag; emissions must stay at 2.
    graph.dispatch({ type: "some/unrelatedAction" });
    expect(emissions).toBe(2);
  });
});
