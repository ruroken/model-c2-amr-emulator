// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const nodemailer = require('nodemailer');
const chalk = require('chalk');

const host = process.env.SMTP_HOST;
const port = process.env.SMTP_PORT;
const smtp_user = process.env.SMTP_AUTHUSER;
const smtp_pass = process.env.SMTP_PASSWORD;
const smpt_sender = process.env.SMTP_SENDER || 'service@quasi.ai';

let emails_enabled = false;
const smtpConfigured = Boolean(host);

const transportOptions = {
  host,
  port,
  secure: false, // MailHog не в TLS
  // не указываем auth, если нет пользователя
};

if (smtp_user && smtp_pass) {
  transportOptions.auth = {
    user: smtp_user,
    pass: smtp_pass,
  };
}

const transporter = smtpConfigured ? nodemailer.createTransport(transportOptions) : null;

// verifying the connection configuration
if (transporter) {
  transporter.verify(function (error, success) {
    if (error) {
      console.error(chalk.red(error));
    } else {
      emails_enabled = true;
      console.log(chalk.green('Email servier is ready!'));
    }
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  if (emails_enabled) {
    try {
      const info = await transporter.sendMail({
        from: smpt_sender, // sender address
        to: to, // list of receivers
        subject: subject, // Subject line
        text: text, // plain text body
        html: html, // html body
      });
      //console.log(info)
    } catch (e) {
      // hide error form client-side
      console.error(
        chalk.red('sendEmail:', 'to:', to, 'email subject:', subject),
        'error:',
        e
      );
    }
  } else {
    console.error(chalk.red('Email server is not comfigured'));
  }
};

module.exports = sendEmail;
