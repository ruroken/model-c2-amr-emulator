// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const { Role, SettingsSchema } = require('../utils');
const chalk = require('chalk');
const logger = require('../logger');
const diffHistory = require('../db/audit-trail').plugin;

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Please provide username'],
      unique: true,
      maxlength: 50,
      minlength: 3,
    },
    fullname: {
      type: String,
      maxlength: 150,
    },
    email: {
      type: String,
      required: [true, 'Please provide email'],
      validate: {
        validator: validator.isEmail,
        message: 'Please provide valid email',
      },
    },
    password: {
      type: String,
      required: [true, 'Please provide password'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: Role.All,
      default: Role.User,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    // refreshToken: {
    //   type: String,
    //   index: true,
    // },
    disabled: {
      type: Boolean,
      default: false,
    },
    settings: SettingsSchema,
    permissions: {
      create: {
        type: Boolean,
        default: true
      },
      read: {
        type: Boolean,
        default: true
      },
      update: {
        type: Boolean,
        default: true
      },
      delete: {
        type: Boolean,
        default: true
      },
    },
    lastLogin: {
      type: Date,
      required: false,
    },
  },
  { timestamps: true }
);

UserSchema.pre('save', async function (next) {
  //console.log(this.model('User'));
  try {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (error) {
    return next(error);
  }
});

UserSchema.methods.comparePassword = async function (canditatePassword) {
  return await bcrypt.compare(canditatePassword, this.password);
};

UserSchema.pre('updateOne', async function (next) {
  try {
    if (this._update.password) {
      const salt = await bcrypt.genSalt(10);
      this._update.password = await bcrypt.hash(this._update.password, salt);
    }
    return next();
  } catch (error) {
    return next(error);
  }
});

// UserSchema.methods.toJSON = function() {
//   var obj = this.toObject();
//   delete obj.__v;
//   return obj;
// }

UserSchema.methods.toDTO = function (isLogin = false) {
  var obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  delete obj.refreshToken;
  delete obj.__v;
  if (!isLogin) delete obj.settings;
  return obj;
};

UserSchema.methods.forAudit = function () {
  return {
    _id: this._id,
    username: this.username,
    fullname: this.fullname,
    company: this.company,
  };
};

const populateArray = [{ path: 'company', select: '_id name' }];

UserSchema.statics.authenticate = async function (username, password) {
  const user = await this.findOne({ username }).populate([
    ...populateArray,
    { path: 'settings.notification.robots', select: '_id serialNumber' },
  ]);
  if (user && (await user.comparePassword(password))) {
    user.lastLogin = Date.now();
    await user.save();
    return user;
  }
  return null;
};

UserSchema.statics.populateArray = function () {
  return populateArray;
};

// UserSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray);
// })

// UserSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });

UserSchema.plugin(diffHistory, {
  omit: [
    'updatedAt',
    '__v',
    'refreshToken',
    'settings',
    'resetPasswordToken',
    'resetPasswordExpires',
    'password',
    'lastLogin',
  ],
});
const User = mongoose.model('User', UserSchema);

User.on('index', (error) => {
  if (error) {
    console.error(chalk.red('OnIndex UserSchema', error, error?.message));
  } else {
    // logger.info('OnIndex UserSchema done');
  }
});

module.exports = User;
