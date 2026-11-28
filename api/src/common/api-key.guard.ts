import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

// n8n y el panel llaman a la API con la cabecera x-api-key. Es una demo, así que
// basta una sola clave compartida; en producción iría un token por consumidor.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const esperada = process.env.API_KEY;
    // Sin clave configurada la API queda abierta: cómodo en local, y el
    // docker-compose siempre define una.
    if (!esperada) return true;

    const req = context.switchToHttp().getRequest<{ path: string; headers: Record<string, string | undefined> }>();
    if (req.path === '/health') return true;

    const recibida = req.headers['x-api-key'] ?? '';
    const a = Buffer.from(recibida);
    const b = Buffer.from(esperada);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Falta la cabecera x-api-key o no es válida');
    }
    return true;
  }
}
