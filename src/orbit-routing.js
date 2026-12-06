import { solarLinkState } from "./orbit-scene.js";

// Direct is the preferred path. The relay can deliver only if both of its
// hops are open. Manual playback follows the architecture the user selected.
export function chooseOrbitRoute(preference, directState, relayState) {
  const relayClear =
    relayState && !relayState.firstBlocked && !relayState.secondBlocked;
  const fallback =
    preference === "auto" && directState.firstBlocked && Boolean(relayClear);
  const route = preference === "venus" || fallback ? "venus" : "direct";
  const state = route === "venus" ? relayState : directState;
  const availability =
    state.firstBlocked || state.secondBlocked ? "outage" : route;
  return { route, state, availability, fallback, relayState };
}

export function selectOrbitRoute(timestampMs, preference) {
  const direct =
    preference === "venus" ? null : solarLinkState(timestampMs, "direct");
  const needsRelay =
    preference === "venus" || (preference === "auto" && direct.firstBlocked);
  const relay = needsRelay ? solarLinkState(timestampMs, "venus") : null;
  return chooseOrbitRoute(preference, direct, relay);
}
