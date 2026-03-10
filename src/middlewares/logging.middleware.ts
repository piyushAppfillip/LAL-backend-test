import logger from '@/config/winston.config';
import { Request, Response, NextFunction } from 'express';

const divider = (title: string) => `\n********* ${title.toUpperCase()} *********\n`;
const space = () => `\n\n\n`;

const pretty = (data: unknown) => JSON.stringify(data, null, 2);

const loggingMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();

  /* ***** Request Log ***** */
  const request = {
    method: req.method,
    url: req.originalUrl,
    headers: req.headers,
    body: req.body,
  };

  logger.info(space());
  logger.info(`${divider('Request')}${pretty(request)}\n`);

  /* ***** Response Log ***** */
  /* ***** Override res.send to log response ***** */
  const oldSend = res.send.bind(res);

  res.send = (body: any) => {
    const duration = Date.now() - startTime;

    let parsedBody: any;
    try {
      parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
    } catch {
      parsedBody = body;
    }

    const response = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      body: parsedBody,
    };

    logger.info(`${divider('Response')}${pretty(response)}`);
    logger.info(space());

    return oldSend(body);
  };

  next();
};

export default loggingMiddleware;
