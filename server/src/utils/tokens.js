const crypto = require('crypto');

// Invitation tokens: 256 bits of randomness, shown to the owner once. Only a SHA-256 hash is stored,
// so a leaked database does not leak usable invitation links.
exports.generateToken = () => crypto.randomBytes(32).toString('base64url');
exports.hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
