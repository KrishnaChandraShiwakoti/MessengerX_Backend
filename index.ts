import http from "http";
import app from "./src/app";
import { PORT as SERVER_PORT } from "./src/config/constant";
import { connectToMongoDB } from "./src/database/mongodb";
import { initSocketIO } from "./src/sockets/io";

connectToMongoDB()
  .then(() => {
    console.log("MongoDB connection established, starting server...");
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB, server not started.", error);
    process.exit(1); // Exit the process with an error code
  });
// if same name imported use alias "as"

const httpServer = http.createServer(app);
initSocketIO(httpServer);

httpServer.listen(SERVER_PORT, () => {
  console.log(`server is running : ${SERVER_PORT}`);
});
