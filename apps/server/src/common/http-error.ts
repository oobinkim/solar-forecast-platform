import { HttpException } from '@nestjs/common';

export class ApiHttpException extends HttpException {
  constructor(statusCode: number, message: string) {
    super(message, statusCode);
  }
}
