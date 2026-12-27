const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique index: the DATABASE guarantees no two accounts share an email
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["fan", "admin"], default: "fan" },
    points: { type: Number, default: 0 }, // used later by the prediction leaderboard
    suspended: { type: Boolean, default: false }, // a suspended fan cannot log in and loses access within seconds
    isOwner: { type: Boolean, default: false }, // the first admin: nobody else can demote or suspend this account
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
