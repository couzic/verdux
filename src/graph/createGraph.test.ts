import type { PayloadAction } from "@reduxjs/toolkit";
import { createSlice } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it } from "vitest";
import { Subject, map, of } from "rxjs";
import { configureRootVertex } from "../config/configureRootVertex";
import type { Vertex } from "../vertex/Vertex";
import { createGraph } from "./createGraph";

describe(createGraph.name, () => {
  describe("root vertex", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: {
          name: "",
        },
        reducers: {
          setName: (state, action: PayloadAction<string>) => {
            state.name = action.payload;
          },
        },
      }),
    });
    let latestState: any;
    let latestLoadableState: any;
    let latestPick: any;
    it("creates graph", () => {
      const graph = createGraph({
        vertices: [rootVertexConfig],
      });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      rootVertex.state$.subscribe((state) => {
        latestState = state;
      });
      rootVertex.loadableState$.subscribe((loadableState) => {
        latestLoadableState = loadableState;
      });
      rootVertex.pick(["name"]).subscribe((pick) => {
        latestPick = pick;
      });
      expect(rootVertex.id).toBe(rootVertexConfig.id);
      expect(rootVertex.currentState).toStrictEqual({ name: "" });
      const expectedLoadableState = {
        status: "loaded",
        errors: [],
        state: { name: "" },
        fields: {
          name: {
            status: "loaded",
            value: "",
            errors: [],
          },
        },
      };
      expect(rootVertex.currentLoadableState).toStrictEqual(expectedLoadableState);
      expect(latestState).toStrictEqual({ name: "" });
      expect(latestLoadableState).toStrictEqual(expectedLoadableState);
      expect(latestPick).toStrictEqual(expectedLoadableState);
    });
    it("creates graph without default redux middleware", () => {
      expect(() =>
        createGraph({
          vertices: [rootVertexConfig],
          excludeDefaultReduxMiddleware: true,
        }),
      ).not.toThrow();
    });
    describe("single downstream vertex", () => {
      const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
        slice: createSlice({
          name: "downstreamVertex",
          initialState: {
            downstreamName: "",
          },
          reducers: {
            setLastName: (state, action: PayloadAction<string>) => {
              state.downstreamName = action.payload;
            },
          },
        }),
      });
      it("has fields from redux state", () => {
        const graph = createGraph({
          vertices: [rootVertexConfig, downstreamVertexConfig],
        });
        const downstreamVertex = graph.getVertexInstance(downstreamVertexConfig);
        expect(downstreamVertex.currentState).toStrictEqual({
          downstreamName: "",
        });
      });
    });
    describe("single downstream vertex with field from upstream vertex", () => {
      const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
        slice: createSlice({
          name: "downstream",
          initialState: {},
          reducers: {},
        }),
        upstreamFields: ["name"],
      });
      it("passes down upstream field", () => {
        const graph = createGraph({
          vertices: [rootVertexConfig, downstreamVertexConfig],
        });
        const downstreamVertex = graph.getVertexInstance(downstreamVertexConfig);
        expect(downstreamVertex.currentState).toStrictEqual({
          name: "",
        });
      });
    });
  });
  describe("root vertex with computed field", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {
        name: "",
      },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
      },
    });
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
    }).computeFromFields(["name"], {
      uppercaseName: ({ name }) => name.toUpperCase(),
    });
    it("computes field", () => {
      const graph = createGraph({
        vertices: [rootVertexConfig],
      });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      expect(rootVertex.currentState).toStrictEqual({
        name: "",
        uppercaseName: "",
      });
      graph.dispatch(rootSlice.actions.setName("John"));
      expect(rootVertex.currentState).toStrictEqual({
        name: "John",
        uppercaseName: "JOHN",
      });
    });
  });
  describe("root vertex with loaded field", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {
        name: "",
      },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
      },
    });
    let receivedUppercaseName$: Subject<string>;
    let receivedStateKeys: string[] | undefined;
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
    }).loadFromFields(["name"], {
      uppercaseName: (state) => {
        receivedStateKeys = Object.keys(state);
        return receivedUppercaseName$;
      },
    });
    it("loads field", () => {
      receivedUppercaseName$ = new Subject();
      const graph = createGraph({
        vertices: [rootVertexConfig],
      });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      graph.dispatch(rootSlice.actions.setName("John"));
      expect(receivedStateKeys).toStrictEqual(["name"]);
      expect(rootVertex.currentLoadableState.status).toBe("loading");
      expect(rootVertex.currentState).toStrictEqual({
        name: "John",
        uppercaseName: undefined,
      });
    });
  });
  describe("root vertex loading from nullable field", () => {
    const dataMapVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "dataMap",
        initialState: { clickedDept: null as null | number },
        reducers: {},
      }),
    }).loadFromFields(["clickedDept"], {
      deptData: () => of(null),
    });
    it("picks from nullable field", () => {
      const graph = createGraph({
        vertices: [dataMapVertexConfig],
      });
      const vertex = graph.getVertexInstance(dataMapVertexConfig);
      let pickedEmissions = 0;
      vertex.pick(["clickedDept"]).subscribe(() => {
        pickedEmissions++;
      });
      expect(pickedEmissions).toBe(1);
    });
  });
  describe("root vertex with reaction", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {
        name: "",
        nameLength: 0,
      },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
        setNameLength: (state, action: PayloadAction<number>) => {
          state.nameLength = action.payload;
        },
      },
    });
    const { setName, setNameLength } = rootSlice.actions;
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
    }).reaction(setName, ({ payload }) => setNameLength(payload.length));
    it("does not consume field change of original field", () => {
      const graph = createGraph({ vertices: [rootVertexConfig] });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      let pickEmissions = 0;
      rootVertex.pick(["name"]).subscribe(() => {
        pickEmissions++;
      });
      graph.dispatch(setName("John"));
      expect(pickEmissions).toBe(2);
    });
  });
  describe("root vertex with field reaction", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {
        name: "",
        nameLength: 0,
      },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
        setNameLength: (state, action: PayloadAction<number>) => {
          state.nameLength = action.payload;
        },
      },
    });
    const { setName, setNameLength } = rootSlice.actions;
    let reactions = 0;
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
    }).fieldsReaction(["name"], ({ name }) => {
      reactions++;
      return setNameLength(name.length);
    });
    it("reacts on first field changed after initial run", () => {
      const graph = createGraph({ vertices: [rootVertexConfig] });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      expect(rootVertex.currentState.nameLength).toBe(0);
      graph.dispatch(setName("John"));
      expect(rootVertex.currentState.nameLength).toBe(4);
      expect(reactions).toBe(1);
    });
    it("does not consume field change of original field", () => {
      const graph = createGraph({ vertices: [rootVertexConfig] });
      const rootVertex = graph.getVertexInstance(rootVertexConfig);
      let pickEmissions = 0;
      rootVertex.pick(["name"]).subscribe(() => {
        pickEmissions++;
      });
      graph.dispatch(setName("John"));
      expect(pickEmissions).toBe(2);
    });
  });
  describe("root vertex with side effect", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {
        name: "",
        nameLength: 0,
      },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
      },
    });
    const { setName } = rootSlice.actions;
    let effectTriggered = false;
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
    }).sideEffect(setName, () => {
      effectTriggered = true;
    });
    it("does not consume field change of original field", () => {
      const graph = createGraph({ vertices: [rootVertexConfig] });
      graph.dispatch(setName("John"));
      expect(effectTriggered).toBe(true);
    });
  });
  describe("root vertex with dependencies", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {},
      reducers: {},
    });
    let receivedDependencies: unknown;
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
      dependencies: {
        name: () => "Bob",
      },
    }).withDependencies((dependencies, config) => {
      receivedDependencies = dependencies;
      return config.load({ loadedName: of(dependencies.name) });
    });
    let vertex: Vertex<typeof rootVertexConfig>;
    beforeEach(() => {
      const graph = createGraph({ vertices: [rootVertexConfig] });
      vertex = graph.getVertexInstance(rootVertexConfig);
    });
    it("provides access to dependency", () => {
      expect(receivedDependencies).toStrictEqual({ name: "Bob" });
      expect(vertex.currentState).toStrictEqual({ loadedName: "Bob" });
    });
    it("exposes vertex dependencies", () => {
      expect(vertex.dependencies.name).toBe("Bob");
    });
  });
  describe("root vertex with INJECTED dependencies", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: {},
      reducers: {},
    });
    const rootVertexConfig = configureRootVertex({
      slice: rootSlice,
      dependencies: {
        name: () => "Bob",
      },
    });
    let vertex: Vertex<typeof rootVertexConfig>;
    beforeEach(() => {
      const graph = createGraph({
        vertices: [rootVertexConfig.injectedWith({ name: "Steve" })],
      });
      vertex = graph.getVertexInstance(rootVertexConfig);
    });
    it("exposes injected vertex dependencies", () => {
      expect(vertex.dependencies.name).toBe("Steve");
    });
  });
  it(".computeFromFields$() supports immediately emitting computer", () => {
    const periodSliderVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "periodSlider",
        initialState: { startYearInputValue: "2013" },
        reducers: {},
      }),
    }).computeFromFields$(["startYearInputValue"], {
      startYear: () => of("2014"),
    });

    const graph = createGraph({
      vertices: [periodSliderVertexConfig],
    });
    const vertex = graph.getVertexInstance(periodSliderVertexConfig);

    expect(vertex.currentState.startYear).toBe("2014");
  });

  it(".computeFromFields$() resets a recomputed field to loading instead of exposing a stale value", () => {
    const rootSlice = createSlice({
      name: "root",
      initialState: { x: 1 },
      reducers: {
        setX: (state, action: PayloadAction<number>) => {
          state.x = action.payload;
        },
      },
    });
    const root = configureRootVertex({ slice: rootSlice }).computeFromFields$(["x"], {
      doubled: (x$) => x$.pipe(map(({ x }) => x * 2)),
    });

    const graph = createGraph({ vertices: [root] });
    const rootInstance = graph.getVertexInstance(root);

    const picks: any[] = [];
    rootInstance.pick(["x", "doubled"]).subscribe((pick) =>
      picks.push({
        x: { status: pick.fields.x.status, value: pick.fields.x.value },
        doubled: {
          status: pick.fields.doubled.status,
          value: pick.fields.doubled.value,
        },
      }),
    );

    graph.dispatch(rootSlice.actions.setX(5));

    const loading = { status: "loading", value: undefined };
    const loaded = (value: number) => ({ status: "loaded", value });
    // The initial run has already settled before we can
    // subscribe, so the first emission is loaded. On the x change, doubled
    // resets to loading before the recomputed value lands — it never pairs the
    // new x = 5 with the stale doubled = 2.
    expect(picks).toStrictEqual([
      { x: loaded(1), doubled: loaded(2) },
      { x: loaded(5), doubled: loading },
      { x: loaded(5), doubled: loaded(10) },
    ]);
  });
});
