import { passkeyLogin } from '../connect';
import { serializeTrustedPasskey } from './trustedPasskey';
import {
  assertPasskeySupport,
  nativePasskeyLoginOptions,
} from './nativePasskeyOptions';

export async function loginWithPasskey(username: string, signal: AbortSignal) {
  assertPasskeySupport();
  const { options } = await passkeyLogin.beginPasskeyLogin({ username }, { signal });
  const publicKey = nativePasskeyLoginOptions(options);
  const key = await navigator.credentials.get({ publicKey, signal });
  if (!key || key.type !== 'public-key') throw new Error('Passkey login cancelled');
  const result = await passkeyLogin.completePasskeyLogin(
    { assertion: serializeTrustedPasskey(key as PublicKeyCredential) },
    { signal },
  );
  if (!result.authenticated) throw new Error('Passkey login failed');
}
