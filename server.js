const { createApp } = require("./app");
const { getConfig } = require("./config/env");

const config = getConfig();
const { app, database } = createApp({ config, databasePath: config.databasePath });
const server = app.listen(config.port, () => {
  console.log(`Internship Board API listening on http://localhost:${config.port}`);
});

function shutDown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
