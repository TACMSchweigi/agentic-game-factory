#!/bin/sh
if [ -z "${HYPERFRAMES_BROWSER_PATH}${PRODUCER_HEADLESS_SHELL_PATH}${PUPPETEER_EXECUTABLE_PATH}" ]; then
  HYPERFRAMES_BROWSER_PATH=$(bun scripts/browser-path.mjs) || exit $?
  export HYPERFRAMES_BROWSER_PATH
fi
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
exec hyperframes render "$@"
