import mongoose, { Schema } from "mongoose";

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const materialOptionsSchema = new Schema(
  {
    tint: {
      type: String,
      trim: true,
    },
    metalness: {
      type: Number,
      min: 0,
      max: 1,
    },
    roughness: {
      type: Number,
      min: 0,
      max: 1,
    },
  },
  { _id: false },
);

const hotspotSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    position: {
      x: {
        type: Number,
        required: true,
      },
      y: {
        type: Number,
        required: true,
      },
      z: {
        type: Number,
        required: true,
      },
    },
  },
  { _id: false },
);

const settingSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
      default: "Untitled Configuration",
    },
    modelName: {
      type: String,
      required: true,
      trim: true,
    },
    modelUrl: {
      type: String,
      required: true,
      trim: true,
    },
    backgroundColor: {
      type: String,
      required: true,
      trim: true,
      match: [
        HEX_COLOR_REGEX,
        "backgroundColor must be a valid #RRGGBB hex color",
      ],
    },
    wireframeMode: {
      type: Boolean,
      default: false,
    },
    materialOptions: {
      type: materialOptionsSchema,
      default: undefined,
    },
    environmentMode: {
      type: String,
      enum: ["minimal", "studio"],
      default: "minimal",
    },
    hotspots: {
      type: [hotspotSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

export const Setting = mongoose.model("Setting", settingSchema);
