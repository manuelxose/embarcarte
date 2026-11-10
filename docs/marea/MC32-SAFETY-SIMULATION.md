# MC-32: safety simulation and physical evidence requirements

`PILOT_SAFETY_GATE = BLOCKED`. The deterministic model in
`scripts/mc32-safety-simulation.test.mjs` is test-only, has no I/O or actuator interface,
and does not connect to the application, a simulator, a device or a vessel. Its boolean
inputs represent injected assumptions, not authenticated signals or verified hardware.
Its recovery and inhibit results describe the model only. They do not prove a physical
safe state, response time, vessel safety, or safe recovery. In particular a software
stop is not a physical emergency stop; manual override and actuator isolation must be
independent physical controls, assessed for the actual steering installation.

Run `node --test scripts/mc32-safety-simulation.test.mjs`. The scenarios cover modeled
crash, communications and GNSS loss, stale and inconsistent observations, watchdog
timeout, invalid and unauthorized commands, restart, manual override, software stop,
missing safety prerequisites and recovery. Initial and restarted state is latched; faults
inhibit simulated commands and recovery requires all modeled conditions and explicit
authorization. These are model assumptions, not implementation or physical test evidence.

| Requirement                    | Evidence required to close                                                                 | Current state                    |
| ------------------------------ | ------------------------------------------------------------------------------------------ | -------------------------------- |
| Independent watchdog           | Independent architecture, fault injection and measured response on representative hardware | BLOCKED: not physically verified |
| Physical emergency stop        | Rated independent stop and isolation circuit, inspection and instrumented bench tests      | BLOCKED: not physically verified |
| Manual override                | Independent takeover design and representative installation tests                          | BLOCKED: not physically verified |
| Power-loss behavior            | Installation-specific hazard analysis and measured loss and restoration tests              | BLOCKED: not physically verified |
| Physical isolation             | Rated independent isolation path and tests under applicable loads                          | BLOCKED: not physically verified |
| Hardware interlocks            | Designed interlocks and injected fault tests on representative hardware                    | BLOCKED: not physically verified |
| Independent fault verification | Review and witnessing by a qualified independent human safety engineer                     | BLOCKED: not performed           |

The controlling design-stage dossier is `products/PILOT-SAFETY-CASE-OUTLINE.md`.
No hardware, actuator, steering, vessel, certification or approval is claimed here.
