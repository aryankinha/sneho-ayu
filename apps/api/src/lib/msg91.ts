import crypto from 'node:crypto'

const AUTH_MODE = process.env.AUTH_MODE || 'password'

/**
 * Generate a random 6-digit OTP.
 */
export function generateOtp(): string {
  return crypto.randomInt(100_000, 999_999).toString()
}

/**
 * SHA-256 hash an OTP for storage (never store plaintext).
 */
export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

/**
 * Send OTP via MSG91 (prod) or skip (dev).
 * Returns the raw OTP only in dev mode so the caller can include it in the response.
 */
export async function sendOtp(phone: string, otp: string): Promise<void> {
  if (AUTH_MODE === 'otp') {
    const apiKey = process.env.MSG91_API_KEY
    const templateId = process.env.MSG91_TEMPLATE_ID
    if (!apiKey || !templateId) {
      throw new Error('MSG91 credentials not configured')
    }

    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: apiKey,
      },
      body: JSON.stringify({
        template_id: templateId,
        short_url: '0',
        recipients: [
          {
            mobiles: phone.startsWith('91') ? phone : `91${phone}`,
            otp,
          },
        ],
      }),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`MSG91 send failed: ${text}`)
    }
  }
  // In password mode we do nothing — OTP is returned directly in the response
}
