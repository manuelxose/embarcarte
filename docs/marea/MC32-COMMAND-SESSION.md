# MC-32 simulated command session

This document supersedes earlier statements that the simulator has no shared command session or that the current response contract is v2. Earlier acceptance reports describe the state at their date and do not establish complete MC-32 acceptance.

An authenticated, signed observe request opens `org.openmarine.mc32.command-session` v1. The simulator returns a random session ID bound to the principal, device, instance epoch, capabilities and expiry (at most 30 seconds and never beyond the credential). The application validates the session and its capabilities against the validated observation. Mutating requests include the session ID in their HMAC and pass it to the simulator; the raw execution path also requires it. Revocation removes sessions, and expiry, identity, capability and replay checks precede mutation. A new observation opens a new session; previously issued sessions expire independently.

The simulation response is now v3, including `INVALID_SESSION`; consumers configured for earlier versions must upgrade. This interface and its credentials are in-process demo facilities, not a production transport or physical actuation interface.

`npm run test:mc32:cross` exercises both repositories, including rejected session version, identity, capabilities, signature, replay, expiry and revocation, preservation of state and successful recovery. The simulator's existing tests cover its other operations. The complete MC-32 contract matrix remains a separate acceptance question.
