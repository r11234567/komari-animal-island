export type PasskeyDescriptorJSON = {
  id: string;
  type: string;
  transports?: AuthenticatorTransport[];
};

function decodePasskeyField(value: string): ArrayBuffer {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length > 16_384) {
    throw new Error('Invalid WebAuthn binary field');
  }
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0)).buffer;
}

function parseDescriptor(entry: PasskeyDescriptorJSON): PublicKeyCredentialDescriptor {
  if (!entry || entry.type !== 'public-key' || typeof entry.id !== 'string') {
    throw new Error('Invalid Passkey credential descriptor');
  }
  return {
    id: decodePasskeyField(entry.id),
    type: 'public-key',
    transports: Array.isArray(entry.transports) ? entry.transports : undefined,
  };
}

function clampTimeout(timeout: unknown): number {
  const numeric = typeof timeout === 'number' && Number.isFinite(timeout) ? timeout : 60_000;
  return Math.min(Math.max(numeric, 1_000), 120_000);
}

export function assertPasskeySupport() {
  if (!globalThis.isSecureContext || !globalThis.navigator?.credentials) {
    throw new Error('Passkey requires a secure browser context');
  }
}

export function nativePasskeyLoginOptions(prompt: unknown): PublicKeyCredentialRequestOptions {
  const data = prompt as {
    publicKey?: {
      challenge?: string;
      rpId?: string;
      timeout?: number;
      userVerification?: string;
      allowCredentials?: PasskeyDescriptorJSON[];
    };
  };
  const json = data?.publicKey;
  if (
    !json ||
    typeof json.challenge !== 'string' ||
    typeof json.rpId !== 'string' ||
    !json.rpId.trim() ||
    json.userVerification !== 'required'
  ) {
    throw new Error('Invalid Passkey request');
  }
  if (json.allowCredentials !== undefined && !Array.isArray(json.allowCredentials)) {
    throw new Error('Invalid Passkey request');
  }
  return {
    challenge: decodePasskeyField(json.challenge),
    rpId: json.rpId,
    timeout: clampTimeout(json.timeout),
    userVerification: 'required',
    allowCredentials: json.allowCredentials?.map(parseDescriptor),
  };
}
