// Tooltip keys for ledger rows match the stage IDs in model.js.
export const helpContent = {
  scenario:
    "Choose baseline, higher-loss or improved assumptions for a modeled mission. Present-day technology loads published component ratings and test results. Select your previous mission to return to its settings.",
  architecture:
    "Choose how Helios sends power to Gaia. The direct route connects the Mercury collectors to Gaia in Earth orbit. The Venus route adds a relay spacecraft orbiting Venus. Switching routes keeps your inputs and restarts the mission steps.",
  incidence:
    "This angle measures how far the panels tilt away from facing the Sun. They collect the most sunlight at 0°, half as much at 60°, and none at 90°.",
  radiator:
    "A radiator sheds waste heat. A higher setting reduces the assumed heat loss at the collector and raises its thermal reserve score.",
  alignment:
    "This slider represents how well Gaia receives incoming light. Zero gives the best reception, and moving toward either −12 or +12 reduces it to zero. The numbers are model units.",
  conversion:
    "Choose how much of Gaia’s electrical power becomes microwaves for Earth. Conservative assumes the greatest conversion loss, reference is the middle case, and optimistic assumes the least.",

  efficiency:
    "The percentage of the sunlight available to a face-on collector that reaches the grid as electricity. This mission reading updates when you complete grid delivery.",
  delivered:
    "Electrical power available to the grid after ground reception and the final conversion losses. The mission shows this reading once you complete delivery.",
  reserve:
    "A score calculated from the radiator setting. The thermal step requires at least 12 points. This score has no temperature units.",
  projectedCapture:
    "The share of face-on sunlight the panels intercept at their current tilt. This percentage leaves conversion losses for later stages.",
  missionState:
    "Shows how far power can travel through the stages you have activated, from the collector through to grid delivery.",
  integrity:
    "The percentage of light sent on the final space link that Gaia receives. It combines the scenario’s capture assumption with your alignment setting.",

  sun: "Sunlight supplies the energy for the entire route. The calculation starts with the solar power that would fall on the collector if its panels faced the Sun.",
  mercury:
    "The Helios collectors orbit Mercury. The model adds up the sunlight their panels collect.",
  venus:
    "If you choose the Venus route, a spacecraft orbiting Venus acts as a relay. It receives laser light from Helios and sends the energy onward to Gaia in a new beam.",
  earth:
    "Gaia receives laser light above Earth. It sends the energy the rest of the way as microwaves, which antennas on the ground can pick up.",
  collector:
    "Each Helios satellite collects sunlight and makes electricity. The map shows the combined power from Mercury and counts each satellite’s collecting area once.",
  relay:
    "The Venus relay turns the laser light it receives into electricity. It uses some of that electricity to power its own laser and send a new beam to Gaia.",
  receiver:
    "Gaia circles Earth. It turns the incoming laser light back into electricity, then uses that electricity to send microwaves to the ground.",
  ground:
    "A field of antennas on Earth catches the microwaves and turns their energy back into electricity. The ground station feeds that electricity into the power grid.",
  optical:
    "On this part of the trip, the energy travels between spacecraft in a beam of laser light. The receiving spacecraft turns the light back into electricity.",
  downlink:
    "Gaia uses electricity to send energy down to Earth as microwaves. These are radio waves that the ground station can receive.",
  sunlight:
    "This is sunlight reaching Helios from the Sun. The spacecraft’s solar panels turn some of that sunlight into electricity.",

  captured:
    "Solar power intercepted by the panels at their current tilt, before conversion to electricity. This mission reading begins when you deploy the collector.",
  thermalRetention:
    "Power left after the model accounts for heat-related losses at the collector. The radiator setting changes how much continues to the next stage.",
  spaceCapture:
    "Optical power remaining after the assumed losses on the last link to Earth orbit, before applying the receiver alignment setting.",
  received:
    "Power reaching Gaia as light after space-link losses and the alignment adjustment. Electrical conversion comes next.",
  microwave:
    "Power Gaia sends toward Earth as microwaves, after converting the electricity available in orbit. Only a share reaches the ground field.",
  rectenna:
    "A rectenna is a receiving antenna that turns microwave power into electricity. This stage shows its electrical output before the final grid losses.",
  standby:
    "A dashed link carries zero power. Its mission stage may still need activation, or the current settings may give zero output.",
  activeTransfer:
    "A solid link means the simulation is transferring power between those stations. The moving pulse shows its direction.",

  orbitPlayback:
    "Follow the route and see how much power each station receives and sends. The Mercury reading combines the Helios collectors. The window uses your main settings, even while paused. Play or move the date slider to see how changing sunlight and the Sun blocking a link affect power on your chosen route.",
  orbitFold:
    "Use + to show the orbits and power readings, or − to tuck them away. This changes the window size. Playback and your main settings stay in sync.",
  networkView:
    "View the collector, relays and ground station together. The lines show which links are carrying power in the mission.",
  spacecraftView:
    "Inspect one illustrative Helios satellite in 3D. Its solar panels follow the panel incidence setting, and Earth provides a backdrop for this close-up.",
  resetView:
    "Restore the starting view of the map or the spacecraft camera. Your mission progress and simulation settings stay in place.",
  zoomIn:
    "Enlarge the network map around the center of your current view. Scroll across the map to inspect another part of the route.",
  zoomOut:
    "Reduce map magnification to see more of the route at once. At 100% the map is at its starting scale.",
  slowOrbit:
    "Slowly move the camera around the spacecraft. You can still drag to look around.",
  quality:
    "Standard draws the spacecraft view in more detail on high-resolution screens. Low power reduces rendering resolution to ease the load on your device.",
  conceptual:
    "Helios uses assumed efficiencies to explore how losses add up. The results depend on those assumptions and do not establish real-world performance.",
  exportMd:
    "Download a Markdown report. A mission report lists collector inputs, stage losses and a comparison of both routes over the selected period. A technology report includes the selected figures, their sources and what remains unknown.",
  exportJson:
    "Download this selection as JSON. Missions include full-route calculations. Technology presets include published values, source links and any component calculation.",
  back: "Return to the previous instruction. Stages you have already activated stay active.",
  resetMission:
    "Restart at deployment and restore the selected scenario’s control defaults. Your scenario and route selections stay in place.",
  advance:
    "Complete the current mission step. Where a step depends on a control, its instructions explain the setting you need.",
  flow: "Follow the power left after each activated stage. Each bar shows that amount as a share of the original face-on solar input.",

  comparison:
    "Compare the electricity each scenario would deliver using the same route and controls. These estimates include all stages, even early in the mission.",
  assumptions:
    "Inspect the starting power and the fractions used to calculate each loss. For example, a fraction of 0.80 passes 80% of a stage’s input onward.",
  stage:
    "One step in the complete power calculation. Its output becomes the input to the next row.",
  inputMW:
    "Power entering this stage, in megawatts. One megawatt (MW) is one million watts.",
  outputMW:
    "Power leaving this stage after its losses, in megawatts. This is the power available to the next stage.",
  lossMW:
    "Power this stage fails to pass on, in megawatts. This can include sunlight or a transmission the receiver misses, as well as energy lost in conversion.",
  retained:
    "The percentage of this stage’s input that the model passes onward. At 80% retention, 10 MW in gives 8 MW out.",
  geometric:
    "This calculation uses the projected area of a tilted panel. A panel facing the Sun intercepts more light than the same panel seen edge-on.",
  hypothetical:
    "The fraction used at this stage is a scenario assumption. Changing it lets you explore how sensitive delivery is to that stage.",

  collectionGap:
    "Tilting the array presents a smaller area to the sunlight. This row shows how much incoming solar power the panels intercept.",
  thermalRejection:
    "This row applies the scenario’s assumed heat-related loss to captured solar power. A higher radiator setting leaves more power for conversion.",
  solarToElectric:
    "The solar panels turn some of the sunlight they collect into electricity. Helios uses that electricity to run its laser.",
  conditioning:
    "The collector’s electronics prepare the electricity for transmission. The model deducts an assumed electrical loss here.",
  mercuryLaser:
    "Electricity from the solar panels powers a laser on Helios. Some energy becomes heat, so the beam carries less power than the laser uses.",
  venusCapture:
    "The Venus relay intercepts a share of the light sent from Mercury. The rest counts as a loss on this link.",
  venusReceiver:
    "The Venus receiver converts the light it captured into electrical power for the relay.",
  venusBuffer:
    "The Venus relay prepares the received electricity for retransmission. The model deducts an assumed loss during this step.",
  venusRetransmit:
    "The Venus relay uses the electricity it made from the incoming light to power its own laser. Its new beam carries energy to Gaia in Earth orbit.",
  beamDivergence:
    "The scenario assumes a share of the light sent toward Earth reaches the receiving station’s area. The alignment adjustment is applied in the next row.",
  receiverPointing:
    "The alignment slider determines how much arriving light Gaia collects. Moving farther from zero reduces the receiver’s optical input.",
  receiverConversion:
    "Gaia turns the laser light it receives into electricity. In the next step it uses that electricity to send microwaves to Earth.",
  microwaveConversion:
    "Gaia uses electricity to make microwaves. The conversion setting determines how much of that electrical power leaves for Earth as radio waves.",
  downlinkCapture:
    "The ground field intercepts a share of the microwave power sent from Earth orbit. The rest counts as a loss before conversion.",
  gridHandoff:
    "The ground station prepares the rectenna’s electricity for the grid. The power left after this final loss is the usable output.",
};
