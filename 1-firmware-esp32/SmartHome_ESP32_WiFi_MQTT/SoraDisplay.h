#pragma once

enum class SetupPage { Sensors, AccessPoint, Login, Configure, Pair };

// A phone may also open the portal on an already provisioned device.
// After login the one-time PIN is consumed. Never print it as 000000.
constexpr SetupPage setupPage(bool online, bool joined, bool ap, bool pin, bool pairing) {
  if (ap && joined && pin) return SetupPage::Login;
  if (pairing) return SetupPage::Pair;
  if (online || !ap) return SetupPage::Sensors;
  return joined ? SetupPage::Configure : SetupPage::AccessPoint;
}
