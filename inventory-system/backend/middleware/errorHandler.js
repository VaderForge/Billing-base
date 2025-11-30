const errorHandler = (err, req, res, next) => {
  console.error('❌ Error:', err.message);

  // Database errors
  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      success: false,
      message: 'Database connection failed',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Server error',
    });
  }

  if (err.code === '42P01') {
    return res.status(500).json({
      success: false,
      message: 'Database table does not exist',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Server error',
    });
  }

  if (err.code === '23505') {
    return res.status(400).json({
      success: false,
      message: 'Duplicate entry',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Server error',
    });
  }

  // Generic error response
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : 'Server error',
  });
};

module.exports = errorHandler;
