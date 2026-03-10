import { Request } from 'express';
import { Sentry } from '@/config/sentry.config';

/* ***** Add user context to all requests automatically ***** */
const attachUserContext = (req: any, scope: any) => {
  if (req.user) {
    Sentry.getCurrentScope().setUser({
      id: req.user.userId,
    });
  }
};

/* ***** Attach custom tags to all requests ***** */
const attachCustomTags = (err: any, req: Request, scope: any) => {
  const statusCode = err.statusCode || err.status || 400;

  scope.setTag('api_version', 'v1');
  scope.setTag('http.method', req.method);
  scope.setTag('route', req.route?.path || req.path);
  scope.setTag('status_code', statusCode.toString());
};

/* ***** Add Extra context to all requests automatically ***** */
const attachContext = (err: any, req: Request, scope: any) => {
  const statusCode = err.statusCode || err.status || 400;

  scope.setContext('Request', {
    method: req.method,
    url: req.originalUrl,
    body: req.body,
    params: req.params,
    query: req.query,
  });

  scope.setContext('Error Context', {
    statusCode,
    message: err.message,
  });

  scope.setContext('Device Information', {
    ip: req.ip,
    user_agent: req.get('user_agent'),
  });
};

/* ***** Add breadcrumbs to all requests automatically ***** */
const attachBreadcrumb = (err: any, scope: any) => {
  scope.addBreadcrumb({
    category: 'error',
    message: err.message,
    level: 'error',
  });
};

const logToSentry = (err: any, req: Request) => {
  Sentry.withScope((scope) => {
    attachUserContext(req, scope);

    attachBreadcrumb(err, scope);
    attachContext(err, req, scope);
    attachCustomTags(err, req, scope);

    Sentry.captureException(err);
  });
};

export { logToSentry };
