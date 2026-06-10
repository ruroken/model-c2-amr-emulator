// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const ExcelJS = require('exceljs');
const uniqueFilename = require('unique-filename');
const dataObjectAdapter = require('./dataObjectAdapter');
const fastcsv = require('fast-csv');
const path = require('path');
const fs = require('fs');
const logger = require('../logger');

const createXlsxFile = async ({ data, fileDir, fileName, adapterConfig }) => {
  const workbook = new ExcelJS.Workbook();

  const adaptedData = data.map((item) =>
    dataObjectAdapter({ config: adapterConfig, data: item })
  );

  const worksheet = workbook.addWorksheet('Sheet 1');

  if (adaptedData.length > 0) {
    const headers = Object.keys(adaptedData[0]);
    worksheet.addRow(headers);

    adaptedData.forEach((row) => {
      worksheet.addRow(Object.values(row));
    });
  }

  const randomPrefixedFileName = uniqueFilename(fileDir, fileName);
  const pathName = `${randomPrefixedFileName}.xlsx`;

  if (!fs.existsSync(fileDir)) {
    fs.mkdirSync(fileDir, { recursive: true });
  }

  const headers = Object.keys(adaptedData[0]);

  const colWidths = headers.map((_, colIdx) => {
    let max = headers[colIdx].length;

    for (const row of adaptedData) {
      const val = Object.values(row)[colIdx];
      const len = val == null ? 0 : String(val).length;
      if (len > max) max = len;
    }

    return Math.min(Math.max(max + 2, 10), 50);
  });

  colWidths.forEach((w, i) => {
    worksheet.getColumn(i + 1).width = w;
  });

  worksheet.getRow(1).font = { bold: true };
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];

  worksheet.columns.forEach((col) => {
    col.alignment = { wrapText: true, vertical: 'middle' };
  });

  await workbook.xlsx.writeFile(pathName);

  return pathName;
};

const createCsvFile = ({ data, fileDir, fileName, adapterConfig }) => {
  let adaptedData = data.map((item) =>
    dataObjectAdapter({ config: adapterConfig, data: item })
  );

  const randomPrefixedFileName = uniqueFilename(fileDir, fileName);
  const pathName = `${randomPrefixedFileName}.csv`;

  if (!fs.existsSync(fileDir)) {
    fs.mkdirSync(fileDir, { recursive: true });
  }

  return new Promise((res, rej) => {
    fastcsv
      .writeToPath(path.resolve(pathName), adaptedData, { headers: true })
      .on('error', (err) => logger.error(err))
      .on('finish', () => {
        res(pathName);
      });
  });
};

module.exports = { createXlsxFile, createCsvFile };
