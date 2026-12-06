# A year of automatic operation

Choose a mission scenario, a collector count, a total collecting area and a route, then start the one-year automatic demonstration. The Mercury readings cover the entire swarm. Each satellite receives the same modeled sunlight and uses the same panel and cooling settings. The simulator treats the stations as deployed. Watch the panel angle and radiator setting change as Mercury moves closer to and farther from the Sun. The text beside the date explains the current decision. A blocked link pauses power transfer across that link until it clears. The route stays the one you chose.

Pause to inspect one moment, drag the date slider to another, or change the playback speed. The annual total is a projection for the full selected year. The running energy total counts only the time through the displayed date. At the end, the simulator holds the final readings until you replay the year or return to the manual mission. Exiting restores your manual settings and tutorial progress. The source data and reports use UTC.

## What the controls do

Sunlight per square metre increases as a spacecraft moves closer to the Sun. A panel looking straight at the Sun receives more light than a tilted panel. The demonstration makes two decisions from the modeled sunlight at Mercury on each date.

- **Panel tilt.** The example sets a limit of 3,000 W/m² of sunlight on the face of the panel. It chooses the smallest whole-degree tilt that keeps projected sunlight within that limit. Turning farther away would collect less light. An engineer can reproduce the check by multiplying face-on sunlight by the cosine of the displayed angle.
- **Radiator setting.** The cooling command rises from 60% at 6,000 W/m² of face-on sunlight to 100% at 14,000 W/m². Between those points it increases linearly and rounds up to a whole percentage point. Beyond them it stays at the nearer endpoint. This drives the simulator’s heat-loss estimate. A percentage on this control does not measure heat removed in watts or predict a hardware temperature.

The exposure limit and radiator settings are engineering assumptions chosen for this demonstration. On MESSENGER, controllers routinely tilted the arrays more than 70° away from the Sun late in the mission to manage heat. MESSENGER also used protective autonomous responses, and its team closely monitored spacecraft health. Those flight results establish a reason to manage exposure. The settings for an actual Helios collector would depend on its materials, temperature measurements, cooling capacity, actuator response and fault tests. [Johns Hopkins APL’s MESSENGER mission overview, pp. 12–13](https://www.jhuapl.edu/sites/default/files/2024-09/34-01-Bedini.pdf#page=8)

## Reading a year's results

The live stages show modeled power in MW. Energy in MWh accumulates as that power is delivered over time. Annual mean grid power equals total delivered MWh divided by elapsed hours. A year containing February 29 has 8,784 hours when the selected dates span 366 days. A run beginning February 29 ends February 28 the following year.

The annual calculation samples the automatic collection and cooling settings at hourly midpoints. It splits the power integral at the modeled starts and ends of solar blockages so a short outage counts for its duration. Scrubbing or speeding up playback changes what you see on screen. The result for a given date and set of assumptions is repeatable at any playback speed.

Helios keeps the chosen receiver capture and conversion assumptions. It has no flight measurements of the entire energy chain. The geometry uses approximate planet positions to check whether the Sun lies between the stations’ host planets. The enlarged local spacecraft tracks illustrate their orbits. The demonstration omits local eclipses, thermal inertia, measured equipment temperatures, aging, repairs, atmospheric weather and ground-station visibility. [Orbit model and assumptions](orbit-playback.md)
