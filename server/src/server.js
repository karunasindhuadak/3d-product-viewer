import "dotenv/config";
import app from "./app.js";
import connectDB from "./db/index.js";

const PORT = process.env.PORT || 5000;

// Connect to MongoDB and start the server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n Server is running on port: ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed !! ", error);
  });
