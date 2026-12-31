#!/bin/sh
# Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
# SPDX-License-Identifier: AGPL-3.0-only
#
# Runs the app on an iPhone simulator (docs/ios.md, "The simulator test").
#   scripts/smoke.sh <App.app> <output folder> [SmokeTests | HostedTests | all]
#   scripts/smoke.sh prepare    For the CI, before the other: starts the simulator without the
#                               services of quiet-services.txt, and compiles the tests.
# HostedTests creates an account on the server the app was exported for: a local one only.
# `all` runs it first: it ends with the account deleted, so SmokeTests finds an app like new. When
# HostedTests fails, SmokeTests may fail only because of what it left.
# Leaves the pictures and the test log in the output folder.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
if [ "$1" != prepare ]; then
  app="$1"
  out="$2"
  tests="${3:-SmokeTests}"
  if [ "$tests" != SmokeTests ]; then
    case "$(plutil -extract apiBase raw -o - "$app/public/build-info.json")" in
      http://localhost:*) ;;
      *) echo "HostedTests needs an app exported for http://localhost." >&2; exit 1 ;;
    esac
  fi
  mkdir -p "$out"
fi

udid="$(xcrun simctl list devices available -j | python3 -c '
import json, sys
runtimes = json.load(sys.stdin)["devices"]
phones = [(name, device) for name, devices in runtimes.items() if "iOS" in name for device in devices if device["name"].startswith("iPhone")]
newest = max(tuple(int(part) for part in name.rsplit("iOS-", 1)[1].split("-")) for name, _ in phones)
phones = [device for name, device in phones if tuple(int(part) for part in name.rsplit("iOS-", 1)[1].split("-")) == newest]
pro = [device for device in phones if device["name"].endswith(" Pro")]
print((pro or phones)[-1]["udid"])
')"
xcrun simctl list devices | grep "$udid"
if [ "$1" = prepare ]; then
  # What `launchctl disable` writes inside a running simulator; read at its next start.
  quiet="/private/var/tmp/com.apple.CoreSimulator.SimDevice.$udid"
  mkdir -p "$quiet"
  {
    echo '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>'
    sed -n 's|^com\..*|<key>&</key><true/>|p' "$here/quiet-services.txt"
    echo '</dict></plist>'
  } >"$quiet/disabled.plist"
  plutil -lint "$quiet/disabled.plist"
  xcrun simctl boot "$udid" || true
  echo "$(date +%T) the simulator is starting"
  exec xcodebuild build-for-testing -quiet -project "$here/../smoke/Smoke.xcodeproj" -scheme Smoke \
    -destination "id=$udid" CODE_SIGN_IDENTITY=-
fi
xcrun simctl bootstatus "$udid" -b >/dev/null
echo "$(date +%T) the simulator is up, load $(sysctl -n vm.loadavg)"
xcrun simctl status_bar "$udid" override --time 9:41 --batteryState charged --batteryLevel 100 || true
# From a clean install, whatever ran before.
xcrun simctl uninstall "$udid" com.openciclo.app || true
xcrun simctl install "$udid" "$app"
# "Save to Files" is a screen of the Files app: its first start is slow.
[ "$tests" = HostedTests ] || xcrun simctl launch "$udid" com.apple.DocumentsApp >/dev/null 2>&1 || true
# A face for the app-lock test.
xcrun simctl spawn "$udid" notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
xcrun simctl spawn "$udid" notifyutil -p com.apple.BiometricKit.enrollmentChanged

echo "$(date +%T) the tests start, load $(sysctl -n vm.loadavg)"
only="Smoke/$tests"
[ "$tests" != all ] || only=Smoke
status=0
xcodebuild test -project "$here/../smoke/Smoke.xcodeproj" -scheme Smoke \
  -destination "id=$udid" "-only-testing:$only" -resultBundlePath "$out/smoke.xcresult" -collect-test-diagnostics never \
  CODE_SIGN_IDENTITY=- >"$out/smoke.log" 2>&1 || status=$?
# XCTest logs every text it types, the 12 words too.
sed -i '' -E "s/Type '[^']*'/Type '…'/" "$out/smoke.log"
grep -E "error:|Test Case|\*\* TEST|not on the screen" "$out/smoke.log" || true
[ "$status" -eq 0 ] || tail -n 250 "$out/smoke.log"

xcrun xcresulttool export attachments --path "$out/smoke.xcresult" --output-path "$out/raw" || true
python3 - "$out" <<'PY'
import json, pathlib, shutil, sys
out = pathlib.Path(sys.argv[1])
manifest = out / "raw" / "manifest.json"
if manifest.exists():
    for test in json.loads(manifest.read_text()):
        for item in test["attachments"]:
            name = item["suggestedHumanReadableName"].split("_")[0]
            if item["exportedFileName"].endswith(".png"):
                shutil.move(out / "raw" / item["exportedFileName"], out / f"{name}.png")
PY
rm -rf "$out/raw" "$out/smoke.xcresult"

# What only the simulator's own disk can tell. Sizes and yes/no only, no contents.
data="$(xcrun simctl get_app_container "$udid" com.openciclo.app data)"
echo "Saved export:"
find "$HOME/Library/Developer/CoreSimulator/Devices/$udid/data/Containers/Shared" -name 'ciclo-diary*.json' \
  -exec python3 -c 'import json, sys; json.load(open(sys.argv[1])); print("  whole,", len(open(sys.argv[1], "rb").read()), "bytes")' {} \;
left="$(find "$data/tmp" -name 'ciclo-*' | wc -l | tr -d ' ')"
echo "Left in the temporary folder: $left"
[ "$left" -eq 0 ] || status=1
for folder in "Library/Application Support/CicloVault" Library/WebKit Library/Cookies Library/HTTPStorages; do
  if [ ! -e "$data/$folder" ]; then
    echo "Not there: $folder"
  elif xattr -p com.apple.metadata:com_apple_backup_excludeItem "$data/$folder" >/dev/null 2>&1; then
    echo "Out of backups: $folder"
  else
    echo "NOT out of backups: $folder"
    status=1
  fi
done
exit "$status"
