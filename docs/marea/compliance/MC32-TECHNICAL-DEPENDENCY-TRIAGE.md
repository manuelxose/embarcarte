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

## Major-version override experiment

Detached worktrees were used to test forced overrides to `glob` 14.0.5 and
`minimatch` 11.0.8. Both experimental lockfiles reported zero audit findings;
the Open Marine build, lint and tests and the Embarcarte MC-32, build,
typecheck, i18n, commerce, SEO, backup, formatting and browser tests passed.
Open Marine's native SQLite dependency was rebuilt after installation with
scripts disabled. These results apply to the experimental lockfiles only.

The override was not adopted: it crosses dependency major-version ranges and
changes behavior that the existing tests do not exhaustively cover. In the
Open Marine checkout, `minimatch('a/b/', 'a/b/*(x)')` returned `true` with
9.0.9 but `false` with 11.0.8; the latter also removed `makeRe`. Development
dependencies including `ignore-walk`, `@tufjs/models` and typescript-eslint
consume minimatch, so successful project regressions alone do not establish
compatibility with all their inputs. The upstream
[minimatch 11 changelog](https://raw.githubusercontent.com/isaacs/minimatch/v11.0.8/changelog.md)
and [glob 14 changelog](https://raw.githubusercontent.com/isaacs/node-glob/v14.0.5/changelog.md)
also document breaking changes. A compatible upstream update or a separately
validated backport remains necessary before claiming those advisories fixed.
