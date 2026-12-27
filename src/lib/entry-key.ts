/** Fingerprint of the one-time entry key, and when it stops working. The key itself is never stored. */
export const ENTRY_HASH = "75d4d9e9aa313c03acbaf9de0662168f9f25a1a37a729415aa750cf82f45e71f", ENTRY_UNTIL = "2027-01-03T12:33:35Z";
export const entryActive = () => Date.now() < Date.parse(ENTRY_UNTIL);
