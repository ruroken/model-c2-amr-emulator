module.exports = {
  async up(db, client) {
    const batchSize = 500;
    const robotMaps = db.collection('robotmaps').find({ name: 'Default' });
    let ops = [];

    while (await robotMaps.hasNext()) {
      const mapDoc = await robotMaps.next();

      ops.push({
        updateOne: {
          filter: { _id: mapDoc.robot },
          update: { $set: { activeRobotMap: mapDoc._id } },
        },
      });

      if (ops.length >= batchSize) {
        await db.collection('robots').bulkWrite(ops);
        ops = [];
      }
    }

    if (ops.length > 0) {
      await db.collection('robots').bulkWrite(ops);
    }

    console.log('✔️Add activeRobotMap for all robotmaps with name="Default"');
  },

  async down(db, client) {
    await db
      .collection('robots')
      .updateMany(
        { robotMapId: { $exists: true } },
        { $unset: { activeRobotMap: '' } }
      );

    console.log(
      '↩️ Revert migration: Deleted field activeRobotMap from robots'
    );
  },
};
