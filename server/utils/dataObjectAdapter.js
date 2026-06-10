// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const dataObjectAdapter = ({config = [], data = {}} = {}) => {
  if(!config || !config.length) return data;

  return config.reduce((acc, { key, value, callback }) => {
    if(Array.isArray(value)) { // if value config has two values, it seems that we need to use callback
      const callbackArgs = {};

      value.forEach(({keyCallback, valueCallback}) => {
        callbackArgs[keyCallback] = data[valueCallback] || null;
      });

      acc[key] = callback(callbackArgs);
    }
    else {
      const objValues = value.split('.');

      if (objValues.length === 1) {
        acc[key] = data[objValues[0]];
      } else {
        let nestedObj = null;

        objValues.forEach((valueKey) => {
          if (!nestedObj) {
            nestedObj = data[valueKey];
          } else {
            nestedObj = nestedObj[valueKey];
          }

          if (typeof nestedObj !== "object" && !Array.isArray(nestedObj)) {
            acc[key] = nestedObj;
          }
        })
      }
    }

    return acc;
  }, {});
};

module.exports = dataObjectAdapter;
