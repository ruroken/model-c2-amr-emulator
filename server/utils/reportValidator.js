const MAX_REPORT_SIZE = 25 * 1024 * 1024; // 25 MB

function validateReportSize(data) {
  const size = Buffer.byteLength(JSON.stringify(data), 'utf8');
  if (size > MAX_REPORT_SIZE) {
    throw new CustomError.BadRequestError(
      `Report too large: ${(size / 1024 / 1024).toFixed(2)} MB (limit 25 MB)`
    );
  }
}

module.exports = {
  MAX_REPORT_SIZE,
  validateReportSize,
};
