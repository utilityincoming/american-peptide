/**
 * Storage key and version for the research-use acknowledgment. Kept out of the
 * 'use client' research-ack module so the root layout (a server component) can
 * inline them in its pre-paint script, which hides the server-rendered banner
 * for visitors who already acknowledged.
 */
export const STORAGE_KEY = 'amp-research-ack'
// Bump to re-prompt all users if the acknowledgment wording materially changes.
export const ACK_VERSION = '1'
