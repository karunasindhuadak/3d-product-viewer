import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    console.error(
      "\n MongoDB connection failed !! MONGODB_URI is not defined in environment variables.",
    );
    process.exit(1);
  }

  try {
    const connectionInstance = await mongoose.connect(mongoUri, {
      dbName: DB_NAME,
    });

    console.log(
      `\n MongoDB connected successfully !! DB HOST: ${connectionInstance.connection.host} | DB NAME: ${connectionInstance.connection.name}`,
    );
  } catch (error) {
    console.error("\n MongoDB connection failed !!", error.message);
    process.exit(1);
  }
};

export default connectDB;
