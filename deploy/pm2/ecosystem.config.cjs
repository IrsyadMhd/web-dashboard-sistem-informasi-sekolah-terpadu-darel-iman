module.exports = {
  apps: [
    {
      name: process.env.WS_APP_NAME || 'simsit-websocket',
      script: './websocket-server.js',
      cwd: process.env.APP_DIR || process.cwd(),
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'staging',
        WS_PORT: process.env.WS_PORT || 6001,
      },
      env_production: {
        NODE_ENV: 'production',
        WS_PORT: process.env.WS_PORT || 6001,
      },
      out_file: './backend/storage/logs/websocket-out.log',
      error_file: './backend/storage/logs/websocket-error.log',
      merge_logs: true,
      time: true,
    },
  ],
}

