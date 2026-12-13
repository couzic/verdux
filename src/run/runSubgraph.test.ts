import type { PayloadAction } from "@reduxjs/toolkit";
import { createAction, createSlice } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";
import { Subject } from "rxjs";
import type { VertexConfigImpl } from "../config/VertexConfigImpl";
import { configureRootVertex } from "../config/configureRootVertex";
import { computeGraphCoreInfo } from "../graph/computeGraphCoreInfo";
import type { GraphRunData } from "./RunData";
import { runSubgraph } from "./runSubgraph";

describe(runSubgraph.name, () => {
  it("handles simplest case", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: {},
        reducers: {},
      }),
    }) as VertexConfigImpl;
    const coreInfo = computeGraphCoreInfo([rootVertexConfig]);
    const reduxState = {
      vertex: {},
      downstream: {},
    };
    const graphRun = runSubgraph(rootVertexConfig, coreInfo, () => reduxState);
    let lastOutput: GraphRunData | undefined = undefined;
    const input: GraphRunData = {
      action: undefined,
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      fieldsByVertexId: {},
      changedFieldsByVertexId: {},
      initialRun: true,
    };
    const input$ = new Subject<GraphRunData>();
    graphRun(input$).subscribe((output) => (lastOutput = output));
    input$.next(input);
    expect(lastOutput).toStrictEqual({
      ...input,
      fieldsByVertexId: { [rootVertexConfig.id]: {} },
      changedFieldsByVertexId: { [rootVertexConfig.id]: {} },
    });
  });

  it("handles single downstream vertex", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: {},
        reducers: {},
      }),
    }) as VertexConfigImpl;
    const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
      slice: createSlice({
        name: "downstreamVertexName",
        initialState: {},
        reducers: {},
      }),
    }) as VertexConfigImpl;
    const coreInfo = computeGraphCoreInfo([rootVertexConfig, downstreamVertexConfig]);
    const reduxState = {
      vertex: {},
      downstream: {
        downstreamVertexName: { vertex: {}, downstream: {} },
      },
    };
    let lastOutput: GraphRunData | undefined = undefined;
    const input: GraphRunData = {
      action: undefined,
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      fieldsByVertexId: {},
      changedFieldsByVertexId: {},
      initialRun: true,
    };
    let outputEmissions = 0;
    const input$ = new Subject<GraphRunData>();
    runSubgraph(
      rootVertexConfig,
      coreInfo,
      () => reduxState,
    )(input$).subscribe((output) => {
      lastOutput = output;
      outputEmissions++;
    });

    input$.next(input);
    expect(outputEmissions).toBe(1);
    expect(lastOutput).toStrictEqual({
      ...input,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: {},
      },
      changedFieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: {},
      },
    });

    input$.next(input);
    expect(outputEmissions).toBe(2);
    expect(lastOutput).toStrictEqual({
      ...input,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: {},
      },
      changedFieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: {},
      },
    });
  });

  it("handles downstream tracked action", () => {
    const trackedAction = createAction("trackedAction");
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: {},
        reducers: {},
      }),
    }) as VertexConfigImpl;
    const downstreamSlice = createSlice({
      name: "downstreamVertexName",
      initialState: { name: "" },
      reducers: {
        setName: (state, action: PayloadAction<string>) => {
          state.name = action.payload;
        },
      },
    });
    const downstreamVertexConfig = rootVertexConfig
      .configureDownstreamVertex({
        slice: downstreamSlice as any,
      })
      .reaction(trackedAction, () => downstreamSlice.actions.setName("Bob")) as VertexConfigImpl;
    const coreInfo = computeGraphCoreInfo([rootVertexConfig, downstreamVertexConfig]);
    const reduxState = {
      vertex: {},
      downstream: {
        downstreamVertexName: { vertex: { name: "" }, downstream: {} },
      },
    };
    const graphRun = runSubgraph(rootVertexConfig, coreInfo, () => reduxState);
    let lastOutput: GraphRunData | undefined = undefined;
    const input: GraphRunData = {
      action: trackedAction(),
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      fieldsByVertexId: {},
      changedFieldsByVertexId: {},
      initialRun: true,
    };
    const input$ = new Subject<GraphRunData>();
    graphRun(input$).subscribe((output) => (lastOutput = output));
    input$.next(input);
    expect(lastOutput).toStrictEqual({
      ...input,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: {
          name: { status: "loaded", value: "", errors: [] },
        },
      },
      changedFieldsByVertexId: {
        [rootVertexConfig.id]: {},
        [downstreamVertexConfig.id]: { name: true },
      },
      reactions: [downstreamSlice.actions.setName("Bob")],
    });
  });
});
