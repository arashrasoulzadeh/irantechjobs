# Frozen report editions

Scheduled/manual collection persists the first closed-period edition on history. Push-only builds publish existing frozen editions but do not create new ones. The live report.json remains a revised view using current archive fields. Older periods are frozen at first capture, not retroactively reconstructed as originally published. Archive writes compare existing bytes before copying and reject conflicts. No historical data is invented.
