export interface EnvVariables {
  PORT: number;
  NODE_ENV: string;
  MONGODB_URI: string;
  SERVICE_AUTH_SECRET: string;
}

export function validateEnv(config: Record<string, unknown>): EnvVariables {
  const nodeEnv = String(config.NODE_ENV || 'development');
  const rawPort = config.PORT ? Number(config.PORT) : 5001;

  if (Number.isNaN(rawPort) || rawPort <= 0 || rawPort > 65535) {
    throw new Error(`Invalid PORT value: ${String(config.PORT)}`);
  }

  const mongodbUri = typeof config.MONGODB_URI === 'string' ? config.MONGODB_URI.trim() : '';
  const serviceAuthSecret =
    typeof config.SERVICE_AUTH_SECRET === 'string' ? config.SERVICE_AUTH_SECRET.trim() : '';

  if (nodeEnv !== 'test') {
    const missing: string[] = [];
    if (!mongodbUri) missing.push('MONGODB_URI');
    if (!serviceAuthSecret) missing.push('SERVICE_AUTH_SECRET');

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables for notification-service: ${missing.join(', ')}. ` +
          'Copy .env.example to .env and configure them before starting.',
      );
    }
  }

  return {
    PORT: rawPort,
    NODE_ENV: nodeEnv,
    MONGODB_URI: mongodbUri,
    SERVICE_AUTH_SECRET: serviceAuthSecret,
  };
}
