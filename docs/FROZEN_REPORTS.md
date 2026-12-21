# Frozen report editions

Closed periods receive a frozen.json edition on build. Scheduled/manual collection persists the first edition on history; existing files are never overwritten. The live report.json remains a revised view using current archive fields. Older periods are frozen at first capture, not retroactively reconstructed as originally published. Push-only builds before the first archival run may create provisional editions; durable publication begins with successful archival. No historical data is invented.
