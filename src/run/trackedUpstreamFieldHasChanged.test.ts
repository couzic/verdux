import { createSlice } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";
import type { VertexConfigImpl } from "../config/VertexConfigImpl";
import { configureRootVertex } from "../config/configureRootVertex";
import type { GraphRunData } from "./RunData";
import { trackedUpstreamFieldHasChanged } from "./trackedUpstreamFieldHasChanged";

const sut = trackedUpstreamFieldHasChanged;

describe(sut.name, () => {
  it("handles case where no tracked field has changed", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: { trackedField: "", untrackedField: "" },
        reducers: {},
      }),
    }) as unknown as VertexConfigImpl;
    const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
      slice: createSlice({
        name: "downstreamVertexName",
        initialState: {},
        reducers: {},
      }),
      upstreamFields: ["trackedField"],
    }) as VertexConfigImpl;
    const data: GraphRunData = {
      action: undefined,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {
          trackedField: {
            status: "loaded",
            value: "",
            errors: [],
          },
          untrackedField: {
            status: "loaded",
            value: "",
            errors: [],
          },
        },
      },
      changedFieldsByVertexId: {
        [rootVertexConfig.id]: { untrackedField: true },
      },
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      initialRun: true,
    };
    expect(sut(downstreamVertexConfig, data)).toBe(false);
  });

  it("detects change in tracked upstream field", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: { trackedField: "" },
        reducers: {},
      }),
    }) as unknown as VertexConfigImpl;
    const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
      slice: createSlice({
        name: "downstreamVertexName",
        initialState: {},
        reducers: {},
      }),
      upstreamFields: ["trackedField"],
    }) as unknown as VertexConfigImpl;
    const data: GraphRunData = {
      action: undefined,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {
          trackedField: {
            status: "loaded",
            value: "",
            errors: [],
          },
        },
      },
      changedFieldsByVertexId: {
        [rootVertexConfig.id]: { trackedField: true },
      },
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      initialRun: true,
    };
    expect(sut(downstreamVertexConfig, data)).toBe(true);
  });

  it("supports missing upstream vertex changed fields", () => {
    const rootVertexConfig = configureRootVertex({
      slice: createSlice({
        name: "root",
        initialState: { trackedField: "" },
        reducers: {},
      }),
    }) as unknown as VertexConfigImpl;
    const downstreamVertexConfig = rootVertexConfig.configureDownstreamVertex({
      slice: createSlice({
        name: "downstreamVertexName",
        initialState: {},
        reducers: {},
      }),
      upstreamFields: ["trackedField"],
    }) as VertexConfigImpl;
    const data: GraphRunData = {
      action: undefined,
      fieldsByVertexId: {
        [rootVertexConfig.id]: {},
      },
      changedFieldsByVertexId: {},
      fieldsReactions: [],
      reactions: [],
      sideEffects: [],
      initialRun: true,
    };
    expect(sut(downstreamVertexConfig, data)).toBe(false);
  });
});
