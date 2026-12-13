const { PrismaClient } = require('@prisma/client');

// BigInt (telegramId) ni JSON ga aylantirish
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function toJSON() { return this.toString(); };

const prisma = new PrismaClient();
module.exports = prisma;
