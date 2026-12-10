class ApiError extends Error {
  // errorCode: optional stable machine-readable code the client can react to (e.g. 'HOUSEHOLD_NOT_FOUND').
  constructor(status, message, details, errorCode) {
    super(message);
    this.status = status;
    this.details = details;
    this.errorCode = errorCode;
  }
}
module.exports = ApiError;
