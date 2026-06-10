const RobotMap = require('../models/RobotMap');
const Robot = require('../models/Robot');
const { runUntar, copyFileToDb } = require('../utils');
const fs = require('fs');
const path = require('node:path');
const sizeOf = require('image-size');
const yaml = require('js-yaml');
const { getGridFSBucket, deleteGridFSFile } = require('../db/gridfs-service');
const Versions = require('compare-versions');
const { StatusCodes } = require('http-status-codes');

const getRobotMaps = async (robotId) => {
  const qs = RobotMap.find({ robot: robotId }).select(
    '_id name waypoints mapUUID mapImage'
  );

  return qs.exec();
};

const updateMapWaypoints = async ({ waypoints, activeRobotMap } = {}) => {
  //console.log(waypoints)
  // const old_wp = this.waypoints.map((w) => {
  //   return { index: w.index, text: w.text, x: w.x, y: w.y, angle: w.angle };
  // });
  let wp = [];
  for (const [idx, obj] of Object.entries(waypoints)) {
    wp.push({
      index: idx,
      text: obj.name,
      x: Number(obj.x),
      y: Number(obj.y),
      angle: Number(obj['θ']),
    });
  }
  //console.log(wp)
  //if (JSON.stringify(old_wp) != JSON.stringify(wp)) {
  return await RobotMap.findOneAndUpdate(
    { _id: activeRobotMap },
    { waypoints: wp },
    { new: true }
  );
};

const updateMapZones = async ({ mapId, zones }) => {
  return RobotMap.findByIdAndUpdate(mapId, { zones }, { new: true });
};

const getRobotMap = async ({ robotMapId }) => {
  const qs = RobotMap.findOne({ _id: robotMapId }).lean();

  return qs.exec();
};

const createRobotMap = async ({
  robotId,
  requestData,
  robotStatus,
  activeRobotMap,
}) => {
  //console.log(robotId)
  const { files, jsonData, yamlData, alreadyExist } = await uploadMap(robotId, requestData);

  //console.log(files);
  const old_version = Versions.compareVersions(robotStatus?.software_version || '1.0.0', '3.0.0') == -1

  if (alreadyExist) {
    const updatedRobotMap = await RobotMap.findOneAndUpdate(
      { mapUUID: jsonData.uuid, robot: robotId },
      {
        name: jsonData.name || 'Default',
        mapDescr: yamlData,
        //mapUUID: jsonData.uuid,
        mapImage: files[0]._id,
        originUUID: jsonData.origin_uuid || jsonData.uuid,
        metadata: jsonData,
      },
      { new: true }
    );

    await Robot.findByIdAndUpdate(robotId, {
      activeRobotMap: updatedRobotMap._id,
    });

    return updatedRobotMap;
  }

  const robotMap = new RobotMap({
    name: jsonData.name || 'Default',
    robot: robotId,
    mapDescr: yamlData,
    mapUUID: jsonData.uuid,
    originUUID: jsonData.origin_uuid || jsonData.uuid,
    metadata: jsonData,
    mapImage: files[0]._id,
    zones: [],
    waypoints: [],
  });

  await robotMap.save();
  await robotMap.populate(RobotMap.populateArray());

  const robotUpdateData = {
    activeRobotMap: robotMap._id,
  };

  if (!alreadyExist && old_version) {
    await RobotMap.findByIdAndDelete(activeRobotMap, { lean: true });

    robotUpdateData.routes = [];
  }

  await Robot.findByIdAndUpdate(robotId, robotUpdateData, { new: true });

  return robotMap;
};

const uploadMap = async (robotId, req) => {
  const folder = await runUntar(req);
  let dimensions;
  let jsonData;
  let yamlData;
  let files;
  let alreadyExist = false;
  try {
    const streams = fs.readdirSync(folder).reduce((acc, f) => {
      const ext = path.extname(f).substring(1).toLowerCase();

      const filePath = path.join(folder, f);
      switch (ext) {
        case 'png':
          acc.push(
            copyFileToDb(filePath, {
              contentType: 'image/png',
              ref: { model: 'RobotMap', path: 'mapImage' },
            })
          );
          dimensions = sizeOf(filePath);
          break;
        case 'yaml':
          yamlData = yaml.load(fs.readFileSync(filePath, 'utf8'));
          break;
        case 'json':
          jsonData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          break;
      }
      return acc;
    }, []);

    if (yamlData && dimensions)
      yamlData = {
        ...yamlData,
        width: dimensions.width,
        height: dimensions.height,
      };

    // if (this.mapUUID?.uuid !== mapuuid?.uuid) {
    //   this.zones = [];
    //   this.mapUUID = mapuuid;
    //   routes_changed = true;
    // }
    if (jsonData.uuid) {
      const mapByUUID = await RobotMap.findOne({
        robot: robotId,
        mapUUID: jsonData.uuid,
      }).lean();

      //console.log(mapByUUID);

      if (mapByUUID) {
        try {
          await deleteGridFSFile(mapByUUID.mapImage);
        } catch(e) {
          console.error(`can not delete ${mapByUUID.mapImage}`)
        }
        alreadyExist = true
      }
    }

    files = await Promise.all(streams);

    //console.log(files);

    // await Promise.all(
    //   files.map(async (file) => {
    //     const field = file.metadata.ref.path;
    //
    //     if (this[field]) {
    //       try {
    //         //console.log("deleting ", this[field])
    //         await getGridFSBucket().delete(this[field]);
    //       } catch (e) {
    //         logger.error({ message: e.message, color: 'red' });
    //       }
    //     }
    //     //console.log("new mapImage ", file._id, field);
    //     this[field] = file._id;
    //   })
    // );
    //console.log("saving ", this._id)
  } finally {
    fs.rmSync(folder, { recursive: true });
  }

  return { jsonData, files, yamlData, alreadyExist };
};

module.exports = {
  createRobotMap,
  getRobotMaps,
  getRobotMap,
  updateMapWaypoints,
  updateMapZones,
};
