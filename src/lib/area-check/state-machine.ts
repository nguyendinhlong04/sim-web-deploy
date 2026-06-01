import { AreaCheckAction, AreaCheckState } from "@/lib/area-check/types";

const ALLOWED_TRANSITIONS: Record<AreaCheckState, AreaCheckState[]> = {
  INIT: ["SERVICE_SELECTED"],
  SERVICE_SELECTED: ["SEARCHING_POSTAL", "FAILED"],
  SEARCHING_POSTAL: ["ADDRESS_CANDIDATES_READY", "RESULT_READY", "FAILED"],
  ADDRESS_CANDIDATES_READY: ["RESOLVING_RESULT", "ADDRESS_CANDIDATES_READY", "FAILED"],
  BANCHI_INPUT_REQUIRED: ["RESOLVING_RESULT", "ADDRESS_CANDIDATES_READY", "FAILED"],
  RESOLVING_RESULT: ["ADDRESS_CANDIDATES_READY", "BANCHI_INPUT_REQUIRED", "RESULT_READY", "FAILED"],
  RESULT_READY: ["ADDRESS_CANDIDATES_READY"],
  FAILED: ["SERVICE_SELECTED", "ADDRESS_CANDIDATES_READY"],
};

export function canTransition(from: AreaCheckState, to: AreaCheckState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: AreaCheckState, to: AreaCheckState): void {
  if (!canTransition(from, to)) {
    throw new Error(`INVALID_STATE_TRANSITION: ${from} -> ${to}`);
  }
}

export function expectedStateForAction(action: AreaCheckAction): AreaCheckState | AreaCheckState[] {
  if (action === "SEARCH_BY_POSTAL") return "SERVICE_SELECTED";
  if (action === "INPUT_ADDRESS_NUM") return "BANCHI_INPUT_REQUIRED";
  if (action === "GO_BACK") return ["ADDRESS_CANDIDATES_READY", "BANCHI_INPUT_REQUIRED", "RESULT_READY"];
  return "ADDRESS_CANDIDATES_READY";
}
