import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{ id?: string; url: string }>();
    if (request.url.startsWith('/metrics')) {
      return next.handle();
    }
    return next.handle().pipe(map((data) => ({ requestId: request.id, data })));
  }
}
