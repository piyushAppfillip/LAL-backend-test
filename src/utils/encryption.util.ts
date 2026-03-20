import { ENV } from '@/config/env.config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const SECRET_KEY = Buffer.from(ENV.ENCRYPTION.KEY, 'hex'); /* ***** 32 bytes = 64 hex chars ***** */
const IV_LENGTH = 16;

export class EncryptionUtil {
  /**
   * Encrypts a plain text message.
   * Returns: "iv:encryptedText" (both hex encoded)
   */
  static encrypt(text: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, SECRET_KEY, iv);

    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);

    /* ***** Prepend IV to cipher text so we can use it during decryption ***** */
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Decrypts an encrypted message string.
   * Expects: "iv:encryptedText" format
   */
  static decrypt(encryptedText: string): string {
    const [ivHex, encrypted] = encryptedText.split(':');

    const iv = Buffer.from(ivHex, 'hex');
    const encryptedBuffer = Buffer.from(encrypted, 'hex');

    const decipher = createDecipheriv(ALGORITHM, SECRET_KEY, iv);

    const decrypted = Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);

    return decrypted.toString('utf8');
  }
}
