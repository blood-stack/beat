# Bloodstack export location

The optional /mnt/data staging directory was absent and its parent denied creation.
Use Beat's assets directory for the film. No elevated access is needed.
The incident lookup for "/mnt/data permission denied" returned registry validation errors.

Bloodshot preflight rejected the closing title at y=643. Its clip bounds need
even pixels. Move the center up one pixel and validate both timelines before export.

Both projects passed preflight and the films passed picture QA in assets.
Keep the preflight step before rendering. The registry check remains blocked by
existing validation errors outside Beat.
