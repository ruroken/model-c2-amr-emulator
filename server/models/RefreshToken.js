const mongoose = require('mongoose');

const RefreshTokenSchema = new mongoose.Schema({
  token: {
    type: String,
    required: [true, 'Please provide token'],
    index: true,
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Please provide user'],
  },
  expireAt : {
    type: Date,
//      default: Date.now
  }
});

RefreshTokenSchema.index({expireAt: 1}, {expireAfterSeconds: 0});
module.exports = mongoose.model('RefreshToken', RefreshTokenSchema);
