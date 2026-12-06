# Helios repository context

Current release: v0.1 Investor Proof of Concept. Read README.md and docs/repository-audit.md before changing the model.

The vanilla browser app uses src/model.js for calculations and src/spacecraft.js for visualization. Keep those concerns separate. Scenario values are hypothetical; do not describe conservation tests or graphics as physical validation.

The historical tech-gap notes and recovered helios-relay-network Python subsystem remain available. The browser and native Python defaults are different models. Compare matched inputs only.

Preserve the MIT license and existing user work. Run npm test, npm run test:browser, npm run report and npm run build for relevant browser/model changes. Run the recovered Python suite when touching that subsystem. Commit only relevant files; do not add local settings, private files or generated caches. Follow the user's current authorization for remote publication.
