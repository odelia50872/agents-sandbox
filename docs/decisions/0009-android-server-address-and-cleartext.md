Status: Accepted
Accepted-by: owner, 2026-12-07, relayed by ceo: "ADRs 0008, 0009, 0010 and 0011 accepted."

# 0009 Android client server address and cleartext HTTP (debug only)

Date: 2026-12-07
Spec: docs/specs/0002-android-notes-client.md (AND-12; "To be decided in ADR": server address for the emulator and how plain `http://` is allowed, for debug and local use only)
Related: ADR 0008 (Android stack)

## Context
The app runs on the Android emulator against the local backend (spec assumption, owner-confirmed). The backend listens on the host on `PORT=3000` (`.env.example`) with base path `/api/v1` and plain HTTP; there is no TLS. Inside the standard Android emulator, `localhost` is the emulator itself; the host machine's loopback is reachable at the fixed alias `10.0.2.2`. Since Android 9 (API 28) cleartext HTTP is blocked by default for apps that target API 28 or later, so the app must opt in explicitly. The spec requires that cleartext be allowed for debug and local use only. Deployment, release, signing and remote backends are out of scope.

## Decision
1. **Base URL.** The debug build type defines `BuildConfig.BASE_URL = "http://10.0.2.2:3000/api/v1/"` (trailing slash, required by Retrofit). The release build type defines `BASE_URL = ""`; no release server exists in scope, and a release build is not expected to talk to any server.
2. **Single source.** The HTTP client is created in one place from `BuildConfig.BASE_URL` (the API factory, ADR 0008). No screen or ViewModel contains a URL.
3. **Cleartext, debug only.** A network security config exists only in the debug source set:
   - `android/app/src/debug/res/xml/network_security_config.xml` with one `domain-config cleartextTrafficPermitted="true"` for the domain `10.0.2.2` (`includeSubdomains="false"`).
   - `android/app/src/debug/AndroidManifest.xml` sets `android:networkSecurityConfig="@xml/network_security_config"` on `<application>`; the manifest merger applies it to debug builds only.
   - The main manifest does not set `android:usesCleartextTraffic` and does not reference a network security config, so release builds keep the platform default (cleartext blocked).
4. **Permission.** The main manifest declares `android.permission.INTERNET`.
5. Changing the port or host (for example for a physical device) is out of scope; it is a one-line change of the debug `buildConfigField` if ever needed.

## Alternatives Considered
- **A. `10.0.2.2` in a debug `buildConfigField`, debug-only network security config limited to that host (chosen).**
  Pros: works on the stock emulator with no extra commands; cleartext is allowed for exactly one host and only in debug builds; release stays secure by default; verified in the spike (debug merged manifest contains the config, release merged manifest does not).
  Cons: does not work from a physical device without a code change (out of scope).
- **B. `adb reverse tcp:3000 tcp:3000` and `http://localhost:3000/api/v1/`.**
  Pros: same URL on emulator and USB-connected device.
  Cons: an extra manual command after every emulator start; forgetting it looks like a server outage (Not OK), which makes AND-12 demonstrations fragile.
- **C. `android:usesCleartextTraffic="true"` in the main manifest.**
  Pros: one attribute.
  Cons: allows cleartext to any host in all build types, including release. Contradicts "debug and local use only". Rejected.
- **D. Global cleartext in a debug-only config (`base-config cleartextTrafficPermitted="true"`).**
  Pros: works for any host in debug.
  Cons: wider than needed; the only required host is `10.0.2.2`.
- **E. TLS on the local backend.**
  Pros: no cleartext at all.
  Cons: requires a backend change (forbidden by the spec) and a trusted local certificate on the emulator.
- **F. Base URL entered in a settings screen at runtime.**
  Pros: flexible.
  Cons: adds UI and persistence not in the spec; local persistence is out of scope.

## Consequences
- The backend must be running on the host on port 3000 for AND-12; no backend change is needed. The backend must listen on an address reachable through the emulator alias (the host loopback is sufficient, because `10.0.2.2` maps to the host's `127.0.0.1`).
- Unit and Compose tests never use `BuildConfig.BASE_URL`; they pass a MockWebServer URL to the API factory (ADR 0011).
- A release build cannot reach the local backend over HTTP. This is intended.

## Recommendation
Adopt alternative A.

## Questions for the owner
None.
