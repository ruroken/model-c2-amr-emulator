// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const User = require('../models/User');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const crypto = require('crypto');
const { sendEmail, validateTemplateRelaxed, toObjectId } = require('../utils');
const { Liquid } = require('liquidjs');
const lengine = new Liquid();

const { verifyRefreshToken, clearAuthCookies } = require('../utils/jwtCookies');
const logger = require('../logger');
const { issueAndSetCookies } = require('../utils/jwtCookies');

const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    throw new CustomError.BadRequestError(
      'Please provide username and password'
    );

  const user = await User.authenticate(username, password);

  if (!user) throw new CustomError.UnauthenticatedError('Invalid Credentials');

  const accessToken = await issueAndSetCookies(res, user);

  res.status(StatusCodes.OK).json({ user: user.toDTO(true), accessToken });
};
const logout = async (req, res) => {
  clearAuthCookies(res);

  res.status(StatusCodes.OK).json({ msg: 'user logged out!' });
};

const refreshToken = async (req, res) => {
  console.log(req.cookies);
  const token = req.cookies.refreshToken;

  console.log(token);

  let payload;
  try {
    payload = await verifyRefreshToken(token);
  } catch(e) {
    console.error('refreshToken -> cannot verify token');
    throw new CustomError.UnauthenticatedError(`Bad refresh token`);
  }	  
  //console.log(payload);
  if (!payload || !payload.sub) {
    console.error('refreshToken -> old token : ', payload);
    throw new CustomError.UnauthenticatedError(`Bad refresh token`);
  }
  //console.log(toObjectId(payload.sub));

  const user = await User.findOne({ _id: payload.sub });

  if (!user) {
    console.error('refreshToken -> bad token : ', payload);
    throw new CustomError.UnauthenticatedError(`Bad refresh token`);
  }

  const accessToken = await issueAndSetCookies(res, user);

  res.status(StatusCodes.OK).json({ user: user.toDTO(), accessToken });
};

const forgotPassword = async (req, res) => {
  //console.log(req.body, req.params, req.query)
  const { email, href, subject_template, html_template, text_template } =
    req.body;

  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(64).toString('hex');
    const expiration = process.env.RESET_PASSWORD_EXPIRATION || 10;
    await user.updateOne({
      resetPasswordToken: token,
      resetPasswordExpires: Date.now() + expiration * 1000 * 60,
    });
    const html = html_template
      ? await lengine.parseAndRender(validateTemplateRelaxed(html_template), {
          fullname: user.fullname,
          expiration,
          href,
          token,
        })
      : null;
    const text = text_template
      ? await lengine.parseAndRender(validateTemplateRelaxed(text_template), {
          fullname: user.fullname,
          expiration,
          href,
          token,
        })
      : null;
    const subject = subject_template
      ? await lengine.parseAndRender(validateTemplateRelaxed(subject_template), {
          fullname: user.fullname,
          expiration,
          href,
          token,
        })
      : null;

    await sendEmail({ to: user.email, subject, html, text });
  } else {
    logger.error({
      message: `forgotPassword: User with email ${email} not found`,
      statusCode: 404,
    });
    //throw new CustomError.NotFoundError(`User with email ${email} not found`);
  }
  res.status(StatusCodes.OK).json({ msg: 'Email sent!' });
};

const resetPassword = async (req, res) => {
  //console.log(req.body)
  const { token, newPassword } = req.body;

  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: Date.now() },
  });

  //  console.log('User:', user)
  if (user) {
    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.status(StatusCodes.OK).json({ msg: 'Success! Password Updated.' });
  } else {
    throw new CustomError.NotFoundError('Reset password token has expired');
  }
};

module.exports = {
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
};
