module.exports = {
  async up(db, client) {
    // TODO write your migration here.
    // See https://github.com/seppevs/migrate-mongo/#creating-a-new-migration-script
    // Example:
    await db.collection('robots').updateMany(
      {},
      {
        $set: {
          'status.temperature': 10,
          'status.pressure': 32,
          'status.humidity': 20,
          'status.airQuality': 58,
        },
      }
    );
  },

  async down(db, client) {
    // TODO write the statements to rollback your migration (if possible)
    // Example:
    await db.collection('robots').updateMany(
      {},
      {
        $unset: {
          'status.temperature': null,
          'status.pressure': null,
          'status.humidity': null,
          'status.airQuality': null,
        },
      }
    );
  },
};
