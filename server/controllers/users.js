// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const User = require('../models/User');
const Company = require('../models/Company');
const {
  DateFormat,
  TimeFormat,
  NumberFormat,
  MeasurementUnits,
  NumberSeparator,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const { USER_PERMISSION_TYPES } = require('../types/userPermissions');

const default_select =
  '-password -__v -resetPasswordToken -resetPasswordExpires -refreshToken -settings';

const getById = async (req, res) => {
  const userId = req.params.id;
  const user = await User.findOne({ _id: userId })
    .select(default_select)
    .populate(User.populateArray());
  if (!user) {
    throw new CustomError.BadRequestError(`User with id ${id} not found`);
  }
  res.status(StatusCodes.OK).json(user);
};

const getAllUsers = async (req, res) => {
  //  console.log(req.query, req.params)
  const { companyId } = req.params;

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const isSelect = req.query.for === 'select';
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;
  const doPage = Boolean(req.query.page && req.query.perPage);

  let filter = handlerRequestFilterQuery(req.query.filter);

  const buildExclude = (s) => {
    const proj = {};
    if (!s) return proj;
    String(s)
      .split(' ')
      .forEach((t) => {
        if (t && t[0] === '-') proj[t.slice(1)] = 0;
      });
    return proj;
  };

  const query = {};
  if (companyId) {
    query.company = toObjectId(companyId);
  }
  if (filter.username) {
    const usernameQuery = createSafeRegexQuery('username', filter.username, 50);
    if (usernameQuery) query.username = usernameQuery;
  }
  if (filter.fullname) {
    const fullnameQuery = createSafeRegexQuery('fullname', filter.fullname, 100);
    if (fullnameQuery) query.fullname = fullnameQuery;
  }
  if (filter.email) {
    const emailQuery = createSafeRegexQuery('email', filter.email, 100);
    if (emailQuery) query.email = emailQuery;
  }

  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: 'companies',
        let: { id: '$company' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'company',
      },
    },
    { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },
    { $sort: { ...sortObj, _id: 1 } },
  ];

  if (doPage) pipeline.push({ $skip: skip }, { $limit: perPage });

  if (isSelect) {
    pipeline.push({
      $project: { _id: 1, fullname: 1, username: 1, company: 1 },
    });
  } else {
    pipeline.push({ $project: buildExclude(default_select) });
  }

  let users = await User.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await User.countDocuments(query);

  if (!isSelect && typeof User.populateArray === 'function') {
    const rest = User.populateArray().filter((p) => p.path !== 'company');
    if (rest.length) await User.populate(users, rest);
  }

  res.status(StatusCodes.OK).json({ users, total });
};

const createUser = async (req, res) => {
  const {
    username,
    fullname,
    email,
    password,
    role,
    companyId,
    permissionType,
    permissions,
  } = req.body;

  const alreadyExists = await User.findOne({ username });
  if (alreadyExists) {
    throw new CustomError.BadRequestError('Username already exists');
  }
  let company = null;
  if (companyId && companyId !== 'CLEAR') {
    company = await Company.findOne({ _id: companyId });
    if (!company) {
      throw new CustomError.BadRequestError(
        `Company with id ${companyId} not found`
      );
    }
    company = company._id;
  }

  // // first registered user is an admin
  // const isFirstAccount = (await User.countDocuments({})) === 0;
  // const role = isFirstAccount ? 'admin' : 'user';
  let userPermissions;

  switch (permissionType) {
    case USER_PERMISSION_TYPES.VIEW_ONLY:
      userPermissions = {
        create: false,
        read: true,
        update: false,
        delete: false,
      };

      break;
    default:
      userPermissions = permissions || {
        create: true,
        read: true,
        update: true,
        delete: true,
      };
  }

  const user = new User({
    username,
    fullname,
    email,
    password,
    role,
    company,
    permissions: userPermissions,
  });

  user.__user = req.user.forAudit();

  await user.save();
  await user.populate(User.populateArray());

  res.status(StatusCodes.CREATED).json(user.toDTO());
};
const updatePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    throw new CustomError.BadRequestError('Please provide both values');
  }
  const user = await User.findOne({ _id: req.user._id });

  const isPasswordCorrect = await req.user.comparePassword(oldPassword);
  if (!isPasswordCorrect) {
    throw new CustomError.UnauthorizedError('Invalid Old Password');
  }
  user.password = newPassword;

  user.__user = req.user.forAudit();
  await user.save();
  res.status(StatusCodes.OK).json({ msg: 'Success! Password Updated.' });
};
// update user with user.save()
const updateUser = async (req, res) => {
  const { fullname, email } = req.body;

  const user = await User.findOne({ _id: req.user._id }).populate(
    User.populateArray()
  );

  if (email) user.email = email;

  if (fullname) user.fullname = fullname;

  user.__user = req.user.forAudit();
  await user.save();
  res.status(StatusCodes.OK).json(user.toDTO());
};

const updatePasswordAdmin = async (req, res) => {
  const userId = req.params.id;
  const newPassword = req.body.newPassword;

  if (!newPassword) {
    throw new CustomError.BadRequestError('Please provide password');
  }

  const user = await User.findOne({ _id: userId });
  if (!user) {
    throw new CustomError.BadRequestError(`User with id ${userId} not found`);
  }

  user.password = newPassword;

  user.__user = req.user.forAudit();
  await user.save();
  res.status(StatusCodes.OK).json({ msg: 'Success! Password Updated.' });
};

const updateUserAdmin = async (req, res) => {
  const userId = req.params.id;
  const { fullname, email, role, companyId, permissions, permissionType } =
    req.body;

  const user = await User.findOne({ _id: userId });
  if (!user) {
    throw new CustomError.BadRequestError(`User with id ${userId} not found`);
  }

  if (email) user.email = email;

  if (fullname) user.fullname = fullname;

  if (role) user.role = role;

  if (companyId) {
    if (companyId === 'CLEAR') user.company = null;
    else {
      const company = await Company.findOne({ _id: companyId });
      if (!company) {
        throw new CustomError.BadRequestError(
          `Company with id ${companyId} not found`
        );
      }
      user.company = company._id;
    }
  }

  let userPermissionsToUpdate;

  switch (permissionType) {
    case USER_PERMISSION_TYPES.VIEW_ONLY:
      userPermissionsToUpdate = {
        create: false,
        read: true,
        update: false,
        delete: false,
      };

      break;
    default:
      userPermissionsToUpdate = permissions || {
        create: true,
        read: true,
        update: true,
        delete: true,
      };
  }

  if (userPermissionsToUpdate) {
    user.permissions = {
      ...user.permissions,
      ...userPermissionsToUpdate,
    };
  }

  user.__user = req.user.forAudit();
  await user.save();
  await user.populate(User.populateArray());
  res.status(StatusCodes.OK).json(user.toDTO());
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const deleteRes = await User.findByIdAndUpdate(id, { disabled: true });
    res.status(200).json({ deleteRes });
  } catch (err) {
    throw new CustomError.BadRequestError('Error during user delete');
  }
};

const activateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const activateRes = await User.findByIdAndUpdate(
      id,
      { disabled: false },
      { new: true }
    );
    res.status(200).json({ activateRes });
  } catch (err) {
    throw new CustomError.BadRequestError('Error during user activation');
  }
};

const getSettings = async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id).select('settings');
  if (!user)
    throw new CustomError.BadRequestError(`User with id ${id} not found`);

  res.status(StatusCodes.OK).json({
    dateFormat: {
      label: user.settings.dateFormat,
      value: user.settings.dateFormat,
    },
    timeFormat: {
      label: user.settings.timeFormat,
      value: user.settings.timeFormat,
    },
    numberFormat: {
      label: user.settings.numberFormat,
      value: user.settings.numberFormat,
    },
    numberSeparator: {
      label: user.settings.numberSeparator,
      value: user.settings.numberSeparator,
    },
    measurement: {
      label: user.settings.measurement,
      value: user.settings.measurement,
    },
  });
};

const getSettingsOptions = async (req, res) => {
  try {
    res.status(StatusCodes.OK).json({
      dateFormat: DateFormat.All.map((format) => ({
        label: format,
        value: format,
      })),
      timeFormat: TimeFormat.All.map((format) => ({
        label: format,
        value: format,
      })),
      numberFormat: NumberFormat.All.map((format) => ({
        label: format,
        value: format,
      })),
      numberSeparator: NumberSeparator.All.map((format) => ({
        label: format,
        value: format,
      })),
      measurement: MeasurementUnits.All.map((meas) => ({
        label: meas,
        value: meas,
      })),
    });
  } catch (err) {
    throw new CustomError.BadRequestError('Settings options not found');
  }
};

const updateSettings = async (req, res) => {
  try {
    const { id } = req.params;

    const updateData = {};

    Object.entries(req.body)?.forEach(([key, value]) => {
      updateData[`settings.${key}`] = value;
    });

    const update = await User.findByIdAndUpdate(id, updateData, {
      new: true,
    }).populate(User.populateArray());
    res.status(StatusCodes.OK).json(update.toDTO(true));
  } catch (err) {
    console.error('updateSettings error', err);
    throw new CustomError.BadRequestError('Settings update error');
  }
};

const updateNotificationSettings = async (req, res) => {
  try {
    const { id } = req.params;
    const { robots, eventTypes, robotEvent } = req.body;
    const update = await User.findByIdAndUpdate(
      id,
      { 'settings.notification': { robotEvent, robots, eventTypes } },
      { returnOriginal: false }
    ).populate([
      { path: 'settings.notification.robots', select: '_id serialNumber' },
    ]);

    res.status(StatusCodes.OK).json(update);
  } catch (e) {
    throw new CustomError.BadRequestError('Settings update error');
  }
};

module.exports = {
  getById,
  getAllUsers,
  createUser,
  updatePassword,
  updateUser,
  updatePasswordAdmin,
  updateUserAdmin,
  deleteUser,
  activateUser,
  getSettingsOptions,
  getSettings,
  updateSettings,
  updateNotificationSettings,
  //    getSingleUser,
  //    showCurrentUser,
};
