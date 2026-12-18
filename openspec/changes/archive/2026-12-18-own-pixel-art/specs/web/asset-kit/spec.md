# Spec Delta

## REMOVED Requirements

### Requirement: Local kit only
**Reason**: The site no longer uses the licensed asset kit; every piece is the project's own art.
**Migration**: None. Builds ignore any kit folder on disk; the folder stays ignored by git.

### Requirement: Pieces without baked text
**Reason**: There are no kit pieces left whose text must be erased.
**Migration**: The app's own pieces carry no baked text, so labels are always written by the app.

### Requirement: Derived pieces stay local
**Reason**: No pieces are derived from the kit any more.
**Migration**: Remove the local `web/.kit-pieces/` folder if present; it is no longer generated.

### Requirement: Pixel-exact drawing
**Reason**: Kit images are no longer drawn. Pixel-exact drawing of the project's own pieces is covered by "Own pixel pieces" in `web/appearance`.
**Migration**: None.
