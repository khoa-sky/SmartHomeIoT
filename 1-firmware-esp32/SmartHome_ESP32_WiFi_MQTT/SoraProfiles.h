#pragma once
#include <stdint.h>
#include <string.h>

// Immutable NET120 storage layout. The fourth field on Profile changes the
// record length, so old CRCs must be checked against the original bytes.
struct LegacyProfile {
  char ssid[33], password[65];
  uint8_t verified;
};
struct LegacySet {
  uint32_t generation;
  uint8_t count;
  LegacyProfile items[5];
};
static_assert(sizeof(LegacySet)==500, "NET120 NVS layout");

struct Profile {
  char ssid[33], password[65];
  uint8_t verified;
  uint8_t autoConnect;
};

struct ProfileSet {
  uint32_t generation;
  uint8_t count;
  Profile items[5];
  uint8_t imported;
  uint8_t reserved[2];

  // A hidden or weak network may not be in the scan. Try visible networks
  // first, then eligible hidden ones. Never retry a disabled profile.
  int choose(uint8_t visible,uint8_t tried) const {
    int fallback=-1;
    for(int i=0;i<count;i++){
      if(!items[i].autoConnect || (tried & (1<<i))) continue;
      if(visible & (1<<i)) return i;
      if(fallback<0) fallback=i;
    }
    return fallback;
  }

  bool migrate(const LegacySet &old) {
    if(old.count>5) return false;
    *this={};
    generation=old.generation;
    count=old.count;
    for(int i=0;i<count;i++){
      memcpy(items[i].ssid,old.items[i].ssid,sizeof(items[i].ssid));
      memcpy(items[i].password,old.items[i].password,sizeof(items[i].password));
      items[i].verified=old.items[i].verified;
      items[i].autoConnect=true;
    }
    return valid();
  }

  int index(const char *ssid) const {
    for (int i=0; i<count; ++i) if (!strcmp(items[i].ssid, ssid)) return i;
    return -1;
  }

  bool remove(int i) {
    if (i < 0 || i >= count) return false;
    for (; i+1 < count; ++i) items[i] = items[i+1];
    items[--count] = {};
    return true;
  }

  bool insert(Profile p, int priority) {
    int old = index(p.ssid);
    if (old < 0 && count == 5) return false;
    if (old >= 0) remove(old);
    if (priority < 0 || priority > count) priority = count;
    for (int i=count; i>priority; --i) items[i] = items[i-1];
    items[priority] = p;
    ++count;
    return true;
  }

  bool valid() const {
    if (count > 5 || !generation || imported>1) return false;
    for (int i=0; i<count; ++i) {
      const Profile &p = items[i];
      if (!*p.ssid || p.ssid[32] || p.password[64] || p.verified>1 ||
          p.autoConnect>1 || index(p.ssid)!=i) return false;
    }
    return true;
  }
};
