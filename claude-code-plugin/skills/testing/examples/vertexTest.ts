// SNIPPET — the cross-skill import paths below are illustrative. In a real
// project, `rootVertexConfig` / `productPageVertexConfig` / `ApiClient` live
// wherever you defined them; adjust imports to your layout.
import { beforeEach, describe, expect, it } from "vitest";
import { of, Subject } from "rxjs";
import type { Graph, Vertex } from "verdux";
import { createGraph } from "verdux";
import type { ApiClient } from "../../dependency-injection/examples/rootWithDeps";
import { rootVertexConfig } from "../../dependency-injection/examples/rootWithDeps";
import { productPageVertexConfig } from "../../dependency-injection/examples/withDependenciesChain";

// Canonical vertex test. Builds a fresh graph per test; injects Subject-based
// service stubs; asserts on currentState / currentLoadableState; drives time
// synchronously with Subject.next().

describe("productPageVertex", () => {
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

  it("starts with no product loaded", () => {
    expect(vertex.currentLoadableState.status).toBe("loading");
  });

  it("enters loaded state when the service emits", () => {
    // Drive the router-derived productId flow (mock the router match$
    // elsewhere if your test needs a specific id). Here we assume the
    // router fired at beforeEach time.
    productLoad$.next({ id: "abc", name: "Widget" });
    expect(vertex.currentLoadableState.status).toBe("loaded");
    expect(vertex.currentState.product).toStrictEqual({
      id: "abc",
      name: "Widget",
    });
  });

  it("maps a 404 to null", () => {
    productLoad$.next(null);
    expect(vertex.currentState.product).toBe(null);
  });

  it("can capture the latest loadable state continuously", () => {
    // `typeof vertex.currentLoadableState` is the ergonomic way to name the
    // captured loadable-state type (VertexLoadableState is keyed by fields).
    let latest: typeof vertex.currentLoadableState;
    vertex.loadableState$.subscribe((_) => (latest = _));
    productLoad$.next({ id: "abc", name: "Widget" });
    expect(latest!.status).toBe("loaded");
  });
});
