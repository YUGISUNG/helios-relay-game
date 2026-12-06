# Technical concept

Helios represents a conceptual solar-power chain from the Sun through a Mercury-region collector to an Earth receiver and a ground rectenna. A configurable Venus relay preserves the original Sun–Mercury–Venus–Earth vision as a comparison case.

The software's immediate purpose is to make assumptions inspectable. A user can change panel incidence, a radiator proxy, an alignment proxy and a conversion assumption, then inspect every stage's power and loss. All reported outputs follow from those inputs.

The collector separates sunlight capture, photovoltaic conversion, electrical conditioning and optical conversion. The Earth segment separates link capture, alignment, optical reception/conversion, microwave conversion, downlink capture, rectification and grid conditioning. The optional relay adds reception, buffering and retransmission losses.

The detailed spacecraft is an illustrative hardware study. It does not instantiate the MW-scale collector implied by an actual design. Its Earth backdrop supports inspection and presentation; it is not the Mercury collector's computed location. The network map remains the route explanation.

Historical research explored diffraction, coherent arrays, structures, control and heat rejection. This release preserves that work but does not treat its conclusions as validated. In particular, earlier assertions that all multi-hop routes are worse were overgeneralized, and earlier output figures omitted conversion stages. The [audit](repository-audit.md) records these corrections.

The next technical step is a reviewed physical model with documented uncertainties and benchmarks. More detailed graphics alone cannot provide that evidence.
