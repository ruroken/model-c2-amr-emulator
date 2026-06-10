'use strict';

var isObject = (o) =>  Object.prototype.toString.call(o) === '[object Object]';
var unset = require('unset-value');

function isEmptyObject(obj) {
  for (var k in obj) {
    if (obj.hasOwnProperty(k)) {
      return false;
    }
  }
  return true;
}

module.exports = function omit(value, keys, opts) {
  opts = opts || {};
  if (typeof value === 'undefined') {
    return {};
  }

  if (Array.isArray(value)) {
    for (var i = 0; i < value.length; i++) {
      value[i] = omit(value[i], keys);
    }
    return value;
  }

  if (!isObject(value)) {
    return value;
  }

  if (typeof keys === 'string') {
    keys = [keys];
  }

  if (!Array.isArray(keys)) {
    return value;
  }

  for (var j = 0; j < keys.length; j++) {
    unset(value, keys[j]);
  }

  for (var key in value) {
    if (value.hasOwnProperty(key)) {
      var keyIsObj = isObject(value[key]);

      if (keyIsObj && isEmptyObject(value[key])) {
        continue;
      }

      value[key] = omit(value[key], keys);

      if (opts.cleanEmpty && keyIsObj && isEmptyObject(value[key])) {
        unset(value, key);
      }
    }
  }

  return value;
};
