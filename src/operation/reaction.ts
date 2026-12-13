import type { UnknownAction } from "@reduxjs/toolkit";
import type { BaseActionCreator } from "../util/ReduxTypes";
import { map } from "rxjs";
import type { VerduxLogger } from "../graph/VerduxLogger";
import { reportError } from "../graph/VerduxLogger";
import type { VertexRun } from "../run/VertexRun";
import type { VertexLoadableState } from "../state/VertexLoadableState";
import { ReactionInput } from "./ReactionInput";

export const reaction = (
  trackedAction: BaseActionCreator<any, any>,
  mapper: (input: VertexLoadableState<any>) => UnknownAction,
  logger?: VerduxLogger,
): VertexRun =>
  map((data) => {
    if (!data.action || data.action.type !== trackedAction.type) {
      return data;
    }
    try {
      const input = new ReactionInput(data.action.payload, data.fields) as VertexLoadableState<any>;
      return {
        ...data,
        reactions: [...data.reactions, mapper(input)],
      };
    } catch (e: any) {
      reportError(
        logger,
        `[verdux] reaction on "${trackedAction.type}" threw an error. ` +
          "The reaction is skipped; future matching actions will still be processed.",
        e,
      );
      return data;
    }
  });
