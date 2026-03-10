import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { ENV } from './env.config';

Sentry.init({
  dsn: ENV.SENTRY.DSN,
  environment: ENV.APP.ENVIRONMENT,
  release: '1.0.0',

  /* ***** Privacy Configuration ***** */
  /***** Setting this to true will send default PII data to Sentry (e.g., IP addresses) ***** */
  sendDefaultPii: true,

  /* ***** Sampling Rates ***** */
  /*****  Percentage of transactions to trace (20% in prod, 100% in dev) ***** */
  tracesSampleRate: ENV.APP.ENVIRONMENT === 'production' ? 0.2 : 1.0,

  /* ***** Percentage of transactions to profile (20% in prod, 100% in dev) */
  profilesSampleRate: ENV.APP.ENVIRONMENT === 'production' ? 0.2 : 1.0,

  /* ***** Integrations ***** */
  integrations: [
    nodeProfilingIntegration() /* ***** Performance profiling ***** */,
    Sentry.httpIntegration() /* ***** Automatic HTTP request tracking ***** */,
    Sentry.expressIntegration() /* ***** Automatic Express instrumentation ***** */,
  ],

  /* ***** Data Filtering - Remove Sensitive Information ***** */
  beforeSend(event: any, hint: any) {
    console.log('📤 Sentry is sending an event:', event.message || event.exception);

    /* ***** Remove sensitive headers ***** */
    if (event.request?.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.cookie;
      delete event.request.headers['x-api-key'];
    }

    /* ***** Remove sensitive data from request body ***** */
    if (event.request?.data) {
      try {
        const data =
          typeof event.request.data === 'string'
            ? JSON.parse(event.request.data)
            : event.request.data;

        delete data.password;
        delete data.token;
        delete data.creditCard;

        event.request.data = JSON.stringify(data);
      } catch (error) {
        console.log(error);
      }
    }

    return event;
  },

  /* ***** Add Custom Tags ***** */
  beforeSendTransaction(transaction: any) {
    transaction.tags = {
      ...transaction.tags,
      node_version: process.version,
    };
    return transaction;
  },
});

console.log('✅ Sentry initialized successfully');

export { Sentry };
