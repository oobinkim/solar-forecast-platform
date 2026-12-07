import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { failure } from '../api-response';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === 'string'
          ? payload
          : Array.isArray((payload as { message?: unknown }).message)
            ? String((payload as { message: unknown[] }).message[0])
            : typeof (payload as { message?: unknown }).message === 'string'
              ? String((payload as { message: unknown }).message)
              : exception.message;

      response.status(status).json(failure(status, message));
      return;
    }

    console.error('Unhandled API error:', exception);
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(failure(HttpStatus.INTERNAL_SERVER_ERROR, 'internal_server_error'));
  }
}
