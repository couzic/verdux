import type { PayloadAction, Reducer } from "@reduxjs/toolkit";

// Structural copies of @reduxjs/toolkit types that its public entrypoint does not export.

export type BaseActionCreator<P, T extends string, M = never, E = never> = {
  type: T;
  match: (action: unknown) => action is PayloadAction<P, T, M, E>;
};

export type ReducerWithInitialState<S> = Reducer<S> & {
  getInitialState: () => S;
};
