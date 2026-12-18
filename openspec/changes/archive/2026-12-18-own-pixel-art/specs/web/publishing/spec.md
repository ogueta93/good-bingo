# Spec Delta

## MODIFIED Requirements

### Requirement: Published site without the asset kit
The automated publication SHALL build the site from the repository alone, with the project's own art, and SHALL NOT download any third-party art. The published site SHALL look the same as a local build.

#### Scenario: Automated build
- **WHEN** the workflow builds the site
- **THEN** the published site uses the project's own look

#### Scenario: Same look as a local build
- **WHEN** the same commit is built locally on a machine that still has the kit folder and by the workflow
- **THEN** both sites show the same pieces, colors and layout
