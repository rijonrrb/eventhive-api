import app from "./app";
import config from "./config/env";

const main = async () => {
  app.listen(config.port, () => {
    console.log(`The EventHive server is running on port ${config.port}`);
  });
};

main();
