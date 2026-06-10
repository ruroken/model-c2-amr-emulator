module.exports = {
  async up(db, client) {
    // TODO write your migration here.
    // See https://github.com/seppevs/migrate-mongo/#creating-a-new-migration-script
    // Example:
    await db
      .collection('companies')
      .updateMany({}, { $set: { hasCarts: false, hasRobots: true } });
  },

  async down(db, client) {
    // TODO write the statements to rollback your migration (if possible)
    // Example:
    await db
      .collection('companies')
      .updateMany({}, { $unset: { hasCarts: null, hasRobots: null } });
  },
};
