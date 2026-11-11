# MC-32 development dependency triage

The current npm audit reports no findings with `--omit=dev` in either
repository. The full audit reports 16 moderate findings in Embarcarte and 21
moderate findings in Open Marine, with no high or critical findings. These
counts refer to dependency paths, not distinct vulnerabilities, and can change
when the advisory database changes.

| Advisory                          | Reported risk                                       | Test-phase assessment                                                                                                                                                                                      |
| --------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GHSA-3g3m-2fjr-6pw4 (`glob`)      | Cancellation may fail to stop filesystem traversal. | Present in development tooling; the audit's offered Angular CLI fix moves to Angular 22, outside the project's Angular 21 constraint. Reachability from this project's commands has not been demonstrated. |
| GHSA-g3hv-75wg-m249 (`minimatch`) | Crafted glob patterns can cause denial of service.  | Present in development tooling; npm offers major version changes including a typescript-eslint downgrade in Open Marine. Reachability from this project's commands has not been demonstrated.              |

Open Marine's compatible updates removed the previously reported critical and
high findings and updated Vitest and PostCSS. Builds and tests must be rerun on
the exact updated lockfile. Until the remaining advisories are resolved or their
reachability is established, avoid feeding untrusted glob patterns or repository
contents to development and CI tooling. This is a triage record, not a claim that
the remaining findings are harmless.
