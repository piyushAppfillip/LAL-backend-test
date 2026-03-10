import DailyRotateFile from 'winston-daily-rotate-file';
import { createLogger, format, transports } from 'winston';

const { combine, timestamp, printf, colorize } = format;

const logFormat = printf(({ level, message, timestamp }) => {
  return `${timestamp} [${level}]: ${message}`;
});

/* ***** Daily File Logging ***** */
const dailyRotateTransport = new DailyRotateFile({
  dirname: 'logs',
  filename: 'app-%DATE%.log',
  datePattern: 'YYYY-MM-DD' /* ***** 1 file per day ***** */,
  zippedArchive: true /* ***** gzip old logs ***** */,
  maxSize: '20m' /* ***** rotate if file exceeds 20MB ***** */,
  maxFiles: '14d' /* ***** keep logs for 14 days ***** */,
});

const logger = createLogger({
  level: 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
  transports: [
    new transports.Console({
      format: combine(colorize(), logFormat),
    }),
    dailyRotateTransport,
  ],
});

export default logger;
