module.exports = {
  apps: [
    {
      name: "truzt-bot",
      script: "./src/index.js",
      cwd: __dirname,
      autorestart: true,
      restart_delay: 2000,
      max_restarts: 20,
      watch: false,
    },
  ],
};
