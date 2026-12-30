// RCC Web: an origin-scoped device credential, not a saved login or PIN.
// IndexedDB stores a non-extractable AES key and ciphertext. This protects
// against a plain storage dump, not malicious scripts running on this origin.
(() => {
  "use strict";
  const bytes = text => new TextEncoder().encode(text);
  const hex = data => Array.from(new Uint8Array(data), b => b.toString(16).padStart(2, "0")).join("");
  async function open() {
    if (!window.isSecureContext || !window.indexedDB || !window.crypto?.subtle) {
      throw new Error("RCC requires HTTPS or localhost and browser storage.");
    }
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("rcc-credentials-v1", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("devices");
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => reject(new Error("Device storage unavailable"));
    });
  }
  async function record(scope, value) {
    const db = await open();
    const id = hex(await crypto.subtle.digest("SHA-256", bytes(scope)));
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("devices", value ? "readwrite" : "readonly");
        const store = tx.objectStore("devices");
        const request = value ? store.put(value, id) : store.get(id);
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = tx.onerror = () => reject(new Error("Cannot access device storage"));
      });
    } finally {
      db.close();
    }
  }
  window.rccDeviceRead = async scope => {
    const data = await record(scope);
    if (!data) return "";
    const plaintext = await crypto.subtle.decrypt(
      {name:"AES-GCM", iv:data.iv, additionalData:bytes(scope)}, data.key, data.ciphertext);
    return new TextDecoder().decode(plaintext);
  };
  window.rccDeviceWrite = async (scope, secret) => {
    if (!/^[0-9a-f]{64}$/.test(secret)) throw new Error("Invalid device credential");
    const key = await crypto.subtle.generateKey({name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      {name:"AES-GCM", iv, additionalData:bytes(scope)}, key, bytes(secret));
    await record(scope, {key, iv, ciphertext});
    return true;
  };
})();
