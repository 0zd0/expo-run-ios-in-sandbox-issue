# `expo run:ios` inside a macOS sandbox

Minimal reproduction: `expo run:ios` relies on Apple Events to work with the Simulator, which sandboxes (Seatbelt, coding agent sandboxes, restricted CI) block.

## Running with a realistic profile

`profile.sb` is the profile of a typical coding agent, reduced to what `expo run:ios` needs. It denies everything by default, Apple Events included. Install the dependencies first, then run from the project root:

```sh
GIT_CONFIG_GLOBAL=/dev/null sandbox-exec \
  -D HOME="$HOME" \
  -D PROJECT_DIR="$(pwd -P)" \
  -f profile.sb \
  "$HOME/Library/pnpm/bin/pnpm" run ios
```

- The full path to the binary bypasses `pnpm` aliases and wrappers, which may start their own Seatbelt sandbox, and macOS does not allow nesting them. `$HOME/Library/pnpm/bin/pnpm` is the location used by the standalone installer, adjust it if yours differs.
- Both `-D` parameters are required, otherwise `sandbox-exec` fails with `string-ref: argument 1 must be: string`.
- `GIT_CONFIG_GLOBAL=/dev/null` is needed because the profile does not allow reading your Git config.
- Node and CocoaPods are expected under `/opt/homebrew` or `/usr/local`. If you use a version manager, add its directory to the read-only paths in `profile.sb`.

## Candidate fix

`patches/@expo__cli.patch` checks for the Simulator process with `pgrep` instead of System Events, and turns a failure to focus the window into a warning.

Uncomment the `@expo/cli` line in `pnpm-workspace.yaml`, reinstall the dependencies, then run the command above again:

```sh
pnpm install --no-frozen-lockfile
```

## Workarounds required to reach the failure

macOS does not allow nested sandboxes, so the build itself needs two workarounds. Neither of them touches `@expo/cli`.

| File                                     | Purpose                                                                                                                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `patches/expo-modules-jsi.patch`         | Disables the SwiftPM sandbox in the `ExpoModulesJSI` xcframework build. Fixed upstream in [d50b61b](https://github.com/expo/expo/commit/d50b61b637a4c5805fec97051cf556d4570b7ada). |
| `plugins/with-disable-swift-sandbox.mjs` | Passes `-disable-sandbox` to the Swift compiler for Pods.                                                                                                                          |