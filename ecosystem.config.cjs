module.exports = {
  apps: [
    {
      name: 'calendar-server',
      script: 'src/index.ts',
      interpreter: 'node',
      interpreter_args: '--import tsx/esm',
      watch: false,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
