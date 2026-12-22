export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(error, req, res, next) {
  const status = error.code === 11000 ? 409
    : error.type === 'entity.too.large' ? 413
      : error.type === 'entity.parse.failed' ? 400
        : error.name === 'CastError' ? 400
          : error.status || error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : error.code === 11000 ? 'A record with this value already exists.' : error.message || 'Internal server error';

  if (status >= 500) console.error(error);
  res.status(status).json({ message });
}
