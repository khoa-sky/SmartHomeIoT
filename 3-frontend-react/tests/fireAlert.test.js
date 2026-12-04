import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFireDismissed, shouldShowFireAlert } from '../src/utils/fireAlert.js';

test('acknowledgement persists inside the same fire episode', () => {
  assert.equal(nextFireDismissed(true, true), true);
  assert.equal(shouldShowFireAlert(true, true), false, 'acknowledged modal stays closed');
  assert.equal(shouldShowFireAlert(true, false), true, 'new unacknowledged fire opens modal');
});

test('safe telemetry resets acknowledgement for both SignalR and polling updates', () => {
  assert.equal(nextFireDismissed(false, true), false);
  assert.equal(nextFireDismissed(false, false), false);
  assert.equal(shouldShowFireAlert(false, true), false, 'no modal while sensor is safe');
});

test('a second fire episode reopens the alert after the first was acknowledged', () => {
  let fireAlert = true;
  let dismissed = false;

  // Episode 1: alert shows, operator acknowledges it.
  assert.equal(shouldShowFireAlert(fireAlert, dismissed), true);
  dismissed = true;
  assert.equal(shouldShowFireAlert(fireAlert, dismissed), false);

  // Sensor returns to safe (this update may arrive only via REST polling fallback).
  fireAlert = false;
  dismissed = nextFireDismissed(fireAlert, dismissed);
  assert.equal(dismissed, false);

  // Episode 2: modal must reappear without a page reload.
  fireAlert = true;
  assert.equal(shouldShowFireAlert(fireAlert, dismissed), true);
});
