const { MAP_ZONES } = require('../types/mapZones');

module.exports = {
  async up(db, client) {
    const robotsData = db.collection('robots').find({});
    const batchSize = 500;
    let buffer = [];

    while (await robotsData.hasNext()) {
      const doc = await robotsData.next();

      if (!doc.mapImage) continue;

      const newObj = {
        robot: doc._id,
        name: 'Default',
        waypoints: doc.waypoints,
        mapImage: doc.mapImage,
        mapDescr: doc.mapDescr,
        mapUUID: doc.mapUUID?.uuid,
        zones: doc.keepOut?.length
          ? doc.keepOut.map((zone) => ({
              type: MAP_ZONES.KEEP_OUT,
              coords: zone,
            }))
          : [],
      };

      buffer.push(newObj);

      if (buffer.length >= batchSize) {
        await db.collection('robotmaps').insertMany(buffer);
        buffer = [];
      }
    }

    if (buffer.length > 0) {
      await db.collection('robotmaps').insertMany(buffer);
      buffer = [];
    }

    console.log('✔️  Data from robots collection migrated to robotmaps');
  },

  async down(db, client) {
    await db.collection('robotmaps').deleteMany({});
    console.log('↩️  Revert migration: deleted collection robotmaps');
  },
};
