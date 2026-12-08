# Durable handoff register

Forward-looking handoffs for this project (MAPSL format). Each needs ID, status (OPEN, ACKNOWLEDGED, CONTINUED, CLOSED or SUPERSEDED), review receipt and a durable continuation pointer. A handoff transfers context, not authority. `maps handoff …` maintains the rows.

| ID | Status | Path | Reviewed | Continued at |
| --- | --- | --- | --- | --- |
