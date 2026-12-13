import { createSlice } from "@reduxjs/toolkit";
import { of } from "rxjs";
import { createGraph } from "../graph/createGraph";
import { configureRootVertex } from "./configureRootVertex";

// Loadable fields are typed as defined once `status` is narrowed to 'loaded',
// on every read path of a vertex instance. Never called: type-checked only.
export function _loadedFieldsDefinedTypeProbe() {
  const vertexConfig = configureRootVertex({
    slice: createSlice({ name: "root", initialState: {}, reducers: {} }),
  }).load({ test: of("test") });

  const vertex = createGraph({ vertices: [vertexConfig] }).getVertexInstance(vertexConfig);

  if (vertex.currentLoadableState.status === "loaded") {
    const _fromState: string = vertex.currentLoadableState.state.test;
    const _fromFields: string = vertex.currentLoadableState.fields.test.value;
  }

  vertex.loadableState$.subscribe((loadableState) => {
    if (loadableState.status === "loaded") {
      const _fromState: string = loadableState.state.test;
      const _fromFields: string = loadableState.fields.test.value;
    }
  });

  vertex.pick(["test"]).subscribe((loadableState) => {
    if (loadableState.status === "loaded") {
      const _fromState: string = loadableState.state.test;
      const _fromFields: string = loadableState.fields.test.value;
    }
  });
}
