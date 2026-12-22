if (!process || !process.env) {
  console.error('❌ process.env is not available');
  process.exit(1);
}

/* -------------------------------------------------------------------------- */
/*                               ENV VALIDATION                                */
/* -------------------------------------------------------------------------- */

const REQUIRED_ENVS = [
  // App
  'PORT',
  'NODE_ENV',

  // Database
  'DB_HOST',
  'DB_PORT',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_DATABASE',

  // JWT
  'JWT_SECRET',
  'JWT_EXPIRES_IN',

  // Redis
  'REDIS_URL',
  'REDIS_HOST',
  'REDIS_PORT',
  'REDIS_PASSWORD',

  // SMTP
  'SMTP_EMAIL_USER',
  'SMTP_EMAIL_PASSWORD',

  /* *****  OAuth ***** */

  // Google
  'GOOGLE_OAUTH_API_URL',

  // Apple
  'APPLE_PRIVATE_KEY',
  'APPLE_TEAM_ID',
  'APPLE_CLIENT_ID',
  'APPLE_KEY_ID',
  'APPLE_SHARED_SECRET',
  'APP_APPLE_ID',

  // Encryption
  'ENCRYPTION_KEY',

  /* *****  AWS ***** */

  // S3
  'AWS_S3_BUCKET_REGION',
  'AWS_S3_BUCKET_NAME',

  // Rekognition
  'AWS_REKOGNITION_REGION',
  'AWS_REKOGNITION_COLLECTION_ID',

  // IAM
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',

  // CloudFront
  'AWS_CLOUDFRONT_URL',

  /* *****  Google ***** */

  'TRANSLATION_API_KEY',
] as const;

for (const key of REQUIRED_ENVS) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

/* -------------------------------------------------------------------------- */
/*                              PROCESS SAFETY                                 */
/* -------------------------------------------------------------------------- */

process.on('exit', (code) => {
  console.log(`🛑 Process exited with code ${code}`);
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received');
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('💥 Unhandled Rejection:', reason);
  process.exit(1);
});

/* -------------------------------------------------------------------------- */
/*                                   ENV                                      */
/* -------------------------------------------------------------------------- */

export const ENV = Object.freeze({
  /* ------------------------------- APP ----------------------------------- */
  APP: {
    PORT: Number(process.env.PORT!),
    ENVIRONMENT: process.env.NODE_ENV as 'development' | 'production',
  },

  /* ------------------------------ DATABASE -------------------------------- */
  DATABASE: {
    HOST: process.env.DB_HOST!,
    PORT: Number(process.env.DB_PORT!),
    USERNAME: process.env.DB_USERNAME!,
    PASSWORD: process.env.DB_PASSWORD!,
    NAME: process.env.DB_DATABASE!,
  },

  /* -------------------------------- JWT ---------------------------------- */
  JWT: {
    SECRET: process.env.JWT_SECRET!,
    EXPIRES_IN: process.env.JWT_EXPIRES_IN!,
  },

  /* -------------------------------- REDIS -------------------------------- */
  REDIS: {
    HOST: process.env.REDIS_HOST! || 'localhost',
    PORT: Number(process.env.REDIS_PORT!) || 6379,
    PASSWORD: process.env.REDIS_PASSWORD! || '',
    URL: process.env.REDIS_URL! || 'redis://localhost:6379',
  },

  /* -------------------------------- SMTP --------------------------------- */
  SMTP: {
    USER: process.env.SMTP_EMAIL_USER!,
    PASSWORD: process.env.SMTP_EMAIL_PASSWORD!,
    SUPPORT_EMAIL: process.env.SMTP_CUSTOMER_SUPPORT!,
  },

  /* -------------------------------- OTP ---------------------------------- */
  OTP: {
    SIGNUP_EXPIRY_SECONDS: Number(process.env.SIGNUP_OTP_EXPIRY_SECONDS || 300),
    FORGOT_PASSWORD_EXPIRY_SECONDS: Number(process.env.FORGOT_PASSWORD_OTP_EXPIRY_SECONDS || 3600),
    EDIT_EMAIL_EXPIRY_SECONDS: Number(process.env.EDIT_EMAIL_OTP_EXPIRY_SECONDS || 300),
    DELETE_PROFILE_EXPIRY_SECONDS: Number(process.env.DELETE_PROFILE_OTP_EXPIRY_SECONDS || 300),
  },

  /* ------------------------------- OAUTH --------------------------------- */
  OAUTH: {
    // Google
    GOOGLE: {
      API_URL: process.env.GOOGLE_OAUTH_API_URL!,
      /* ***** Client IDs a Google sign-in token may be made for (comma separated). The apps ask
       * for tokens for the web client ID; the iOS and Android ones are ours too. ***** */
      CLIENT_IDS: (
        process.env.GOOGLE_CLIENT_IDS ||
        [
          '61396294594-bbo3gcvorsq5bgi1341gnrpo49j2pqjt.apps.googleusercontent.com',
          '61396294594-afso1svsbrlei7661ekfa0uftu19j3fc.apps.googleusercontent.com',
          '61396294594-5dn7ebp2la9sqqb6toijj70qb8gn7dhl.apps.googleusercontent.com',
          '61396294594-k3ce3v8jpv4evvr080obk7pitl0hd4bc.apps.googleusercontent.com',
          '61396294594-ri4c4vdlv84r1e1vch0p1sojnnk5jkii.apps.googleusercontent.com',
        ].join(',')
      )
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    },

    // Apple
    APPLE: {
      PRIVATE_KEY: process.env.APPLE_PRIVATE_KEY!,
      TEAM_ID: process.env.APPLE_TEAM_ID!,
      CLIENT_ID: process.env.APPLE_CLIENT_ID!,
      KEY_ID: process.env.APPLE_KEY_ID!,
      SHARED_SECRET: process.env.APPLE_SHARED_SECRET!,
      APP_ID: process.env.APP_APPLE_ID!,
    },
  },

  /* -------------------------------- AWS ---------------------------------- */
  AWS: {
    IAM: {
      ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID!,
      SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY!,
    },

    S3: {
      REGION: process.env.AWS_S3_BUCKET_REGION!,
      BUCKET_NAME: process.env.AWS_S3_BUCKET_NAME!,
    },

    REKOGNITION: {
      REGION: process.env.AWS_REKOGNITION_REGION!,
      COLLECTION_ID: process.env.AWS_REKOGNITION_COLLECTION_ID!,
    },

    CLOUDFRONT: {
      URL: process.env.AWS_CLOUDFRONT_URL!,
    },
  },

  ENCRYPTION: {
    KEY: process.env.ENCRYPTION_KEY!,
  },

  /* -------------------------------- GOOGLE ---------------------------------- */

  GOOGLE: {
    TRANSLATE_API_KEY: process.env.TRANSLATION_API_KEY!,
  },

  SENTRY: {
    DSN: process.env.SENTRY_DSN || '',
  },
});
