import mongoose from "mongoose";

export const connectDb = (uri: string) => mongoose.connect(uri);

export const disconnectDb = () => mongoose.disconnect();

export const isDbReady = (): boolean =>
  mongoose.connection.readyState === mongoose.ConnectionStates.connected;
