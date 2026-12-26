#include "SoraNetwork.h"
#include <Preferences.h>
#include <psa/crypto.h>
#include <mbedtls/base64.h>
#include <cJSON.h>
#include <memory>
#include <time.h>

namespace {
using Bytes=std::unique_ptr<uint8_t[]>;
String encode(const uint8_t *src,size_t len){
  size_t n=0,cap=4*((len+2)/3)+1;
  Bytes out(new(std::nothrow) uint8_t[cap]);
  if(!out || mbedtls_base64_encode(out.get(),cap,&n,src,len))return "";
  return String((char*)out.get(),n);
}
size_t decode(const String &input,uint8_t *dest,size_t cap){
  size_t n=0;
  if(mbedtls_base64_decode(dest,cap,&n,(const uint8_t*)input.c_str(),input.length()))return 0;
  return n;
}
struct Key {
  psa_key_id_t id=0;
  ~Key(){if(id)psa_destroy_key(id);}
};
struct Secret {
  uint8_t bytes[32]{};
  ~Secret(){explicit_bzero(bytes,sizeof(bytes));}
};
bool derive(psa_key_id_t priv,const uint8_t *peer,Secret &key){
  Secret raw;
  size_t n=0;
  if(psa_raw_key_agreement(PSA_ALG_ECDH,priv,peer,65,raw.bytes,32,&n)!=PSA_SUCCESS || n!=32)return false;
  psa_key_derivation_operation_t op=PSA_KEY_DERIVATION_OPERATION_INIT;
  const String label="SoraHome/wifi/v1/"+soraDeviceName();
  uint8_t salt[32]={};
  bool ok=psa_key_derivation_setup(&op,PSA_ALG_HKDF(PSA_ALG_SHA_256))==PSA_SUCCESS &&
    psa_key_derivation_input_bytes(&op,PSA_KEY_DERIVATION_INPUT_SALT,salt,32)==PSA_SUCCESS &&
    psa_key_derivation_input_bytes(&op,PSA_KEY_DERIVATION_INPUT_SECRET,raw.bytes,32)==PSA_SUCCESS &&
    psa_key_derivation_input_bytes(&op,PSA_KEY_DERIVATION_INPUT_INFO,(const uint8_t*)label.c_str(),label.length())==PSA_SUCCESS &&
    psa_key_derivation_output_bytes(&op,key.bytes,32)==PSA_SUCCESS;
  psa_key_derivation_abort(&op);
  return ok;
}
}

// Called only after local authentication. Each client has an independent slot.
static String pairChannel(const String &peer64,const String &pinned,const char *slot){
  Preferences store;
  if(psa_crypto_init()!=PSA_SUCCESS || !store.begin("sora_link",false))return "";
  uint8_t peer[65],pub[65];
  if(decode(peer64,peer,65)!=65 || peer[0]!=4)return "";
  psa_key_attributes_t a=PSA_KEY_ATTRIBUTES_INIT;
  psa_set_key_type(&a,PSA_KEY_TYPE_ECC_KEY_PAIR(PSA_ECC_FAMILY_SECP_R1));
  psa_set_key_bits(&a,256);
  psa_set_key_usage_flags(&a,PSA_KEY_USAGE_DERIVE|PSA_KEY_USAGE_EXPORT);
  psa_set_key_algorithm(&a,PSA_ALG_ECDH);
  Key priv;
  Secret secret,key;
  size_t n=0;
  if(store.isKey("priv")){
    if(store.getBytes("priv",secret.bytes,32)!=32 || psa_import_key(&a,secret.bytes,32,&priv.id)!=PSA_SUCCESS)return "";
  }else{
    if(pinned.length() || psa_generate_key(&a,&priv.id)!=PSA_SUCCESS ||
       psa_export_key(priv.id,secret.bytes,32,&n)!=PSA_SUCCESS || n!=32 ||
       store.putBytes("priv",secret.bytes,32)!=32)return "";
  }
  if(psa_export_public_key(priv.id,pub,65,&n)!=PSA_SUCCESS || n!=65)return "";
  String pin=encode(pub,n);
  if(!pin.length() || (pinned.length() && pinned!=pin))return "";
  if(!derive(priv.id,peer,key) || store.putBytes(slot,key.bytes,32)!=32)return "";
  return pin;
}

String soraPair(const String &peer64,const String &pinned){
  return pairChannel(peer64,pinned,"channel");
}

String soraPairWeb(const String &peer64){
  if(peer64.length()!=88)return "";
  return pairChannel(peer64,"","web");
}

bool soraRevokeWeb(){
  Preferences store;
  return store.begin("sora_link",false) && (!store.isKey("web") || store.remove("web"));
}

// MQTT carries only a random correlation ID and a nonce + ciphertext + GCM tag.
String soraRemote(const String &frame){
  if(frame.length()<73 || frame.length()>1100 || frame[32]!='.' || time(nullptr)<1704067200)return "";
  String id=frame.substring(0,32);
  for(char c:id)if(!isxdigit(c))return "";
  Preferences store;
  Secret key;
  if(psa_crypto_init()!=PSA_SUCCESS || !store.begin("sora_link",false))return "";
  psa_key_attributes_t a=PSA_KEY_ATTRIBUTES_INIT;
  psa_set_key_type(&a,PSA_KEY_TYPE_AES);
  psa_set_key_bits(&a,256);
  psa_set_key_usage_flags(&a,PSA_KEY_USAGE_ENCRYPT|PSA_KEY_USAGE_DECRYPT);
  psa_set_key_algorithm(&a,PSA_ALG_GCM);
  Key cipher;

  Bytes wire(new(std::nothrow) uint8_t[1536]),plain(new(std::nothrow) uint8_t[801]);
  if(!wire || !plain)return "";
  size_t len=decode(frame.substring(33),wire.get(),800),n=0;
  String aad="SoraHome/wifi/v1/"+soraDeviceName()+"/"+id+"/";
  String req=aad+"request";
  if(len<=28)return "";
  auto decrypt=[&](const char *slot){
    if(!store.isKey(slot) || store.getBytes(slot,key.bytes,32)!=32 ||
       psa_import_key(&a,key.bytes,32,&cipher.id)!=PSA_SUCCESS)return false;
    if(psa_aead_decrypt(cipher.id,PSA_ALG_GCM,wire.get(),12,(const uint8_t*)req.c_str(),req.length(),
       wire.get()+12,len-12,plain.get(),800,&n)==PSA_SUCCESS)return true;
    psa_destroy_key(cipher.id);
    cipher.id=0;
    return false;
  };
  // Android's random IDs can start with b1 too. Only authenticated frames count.
  bool browser=id.startsWith("b1") && decrypt("web");
  if(!browser && !decrypt("channel"))return "";
  const char *last=browser?"webLast":"last";
  plain[n]=0;
  String input((char*)plain.get(),n);
  explicit_bzero(plain.get(),801);
  std::unique_ptr<cJSON,decltype(&cJSON_Delete)> root(cJSON_Parse(input.c_str()),cJSON_Delete);
  auto field=[&](const char *k){return cJSON_GetObjectItemCaseSensitive(root.get(),k);};
  const char *rid=cJSON_GetStringValue(field("requestId"));
  const char *op=cJSON_GetStringValue(field("operation"));
  double ts=cJSON_GetNumberValue(field("issuedAt"));
  double now=double(time(nullptr))*1000;
  if(!rid || id!=rid || !op || !isfinite(ts) || ts<now-30000 || ts>now+10000)return "";
  const auto *data=field("data");
  const auto *verify=cJSON_GetObjectItemCaseSensitive(data,"verifyNow");
  bool remove=!strcmp(op,"wifi.delete");
  bool options=browser && !strcmp(op,"wifi.reorder") && cJSON_IsFalse(verify);
  if(remove || !strcmp(op,"wifi.save") || !strcmp(op,"wifi.reorder")){
    if(remove && (!browser || !cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(data,"confirm"))))return "";
    if(!remove && !options && !cJSON_IsTrue(verify))return "";
    if(uint64_t(ts)<=store.getULong64(last,0) || store.putULong64(last,uint64_t(ts))!=8)return "";
  }else if(strcmp(op,"wifi.scan") && strcmp(op,"wifi.scan.result") && strcmp(op,"wifi.list") &&
           strcmp(op,"wifi.status") && strcmp(op,"device.info"))return "";
  root.reset();
  String response=soraRequest(input,0,false,true);
  String res=aad+"response";
  if(!response.length() || psa_generate_random(wire.get(),12)!=PSA_SUCCESS ||
     psa_aead_encrypt(cipher.id,PSA_ALG_GCM,wire.get(),12,(const uint8_t*)res.c_str(),res.length(),
       (const uint8_t*)response.c_str(),response.length(),wire.get()+12,1524,&n)!=PSA_SUCCESS)return "";
  return id+"."+encode(wire.get(),n+12);
}
