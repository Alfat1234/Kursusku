import {
  All,
  BadGatewayException,
  Controller,
  Get,
  HttpException,
  Param,
  ParseIntPipe,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type Registration = {
  pesertaId: number;
  kursusId: number;
};

type Course = {
  id: number;
  jadwal: string | null;
  silabus: string | null;
  materi: string | null;
  kuota: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRegistration(value: unknown): value is Registration {
  return (
    isRecord(value) &&
    Number.isInteger(value.pesertaId) &&
    Number.isInteger(value.kursusId)
  );
}

function isCourse(value: unknown): value is Course {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    (typeof value.jadwal === 'string' || value.jadwal === null) &&
    (typeof value.silabus === 'string' || value.silabus === null) &&
    value.materi === value.silabus &&
    Number.isInteger(value.kuota)
  );
}

@Controller()
export class GatewayController {
  private resolveTarget(path: string): string | null {
    if (path === '/graphql' || path.startsWith('/graphql?')) {
      return 'http://127.0.0.1:3001';
    }
    if (path.startsWith('/v1/kursus') || path.startsWith('/v2/kursus')) {
      return 'http://127.0.0.1:3001';
    }
    if (path.startsWith('/v1/peserta') || path.startsWith('/v2/peserta')) {
      return 'http://127.0.0.1:3002';
    }
    if (path.startsWith('/v1/pendaftaran') || path.startsWith('/v2/pendaftaran')) {
      return 'http://127.0.0.1:3003';
    }
    return null;
  }

  @Get(['v1/pendaftaran/:id/lengkap', 'v2/pendaftaran/:id/lengkap'])
  async getPendaftaranLengkap(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Pick<Request, 'path' | 'headers'>,
  ) {
    const version = req.path.startsWith('/v2/') ? 'v2' : 'v1';
    const authorization = req.headers.authorization;
    const pendaftaran = await this.getJson(
      `http://127.0.0.1:3003/${version}/pendaftaran/${id}`,
      authorization,
    );

    if (!isRegistration(pendaftaran)) {
      throw new BadGatewayException(
        'Service pendaftaran mengembalikan data yang tidak valid',
      );
    }

    const [kursus, peserta] = await Promise.all([
      this.getJson(
        `http://127.0.0.1:3001/${version}/kursus/${pendaftaran.kursusId}`,
      ),
      this.getJson(
        `http://127.0.0.1:3002/${version}/peserta/${pendaftaran.pesertaId}`,
        authorization,
      ),
    ]);

    if (!isCourse(kursus)) {
      throw new BadGatewayException(
        'Service kursus mengembalikan data kursus yang tidak valid',
      );
    }

    return {
      pendaftaran: { ...pendaftaran, jadwalKelas: kursus.jadwal },
      kursus,
      peserta,
    };
  }

  private async getJson(url: string, authorization?: string): Promise<unknown> {
    let response: globalThis.Response;
    try {
      response = await fetch(url, {
        headers: authorization ? { authorization } : undefined,
      });
    } catch (error) {
      throw new BadGatewayException('Gagal menghubungi service KursusKu', {
        cause: error,
      });
    }

    const body = await response.text();
    if (!response.ok) {
      throw new HttpException(
        body || `Service mengembalikan status ${response.status}`,
        response.status,
      );
    }

    try {
      return JSON.parse(body) as unknown;
    } catch (error) {
      throw new BadGatewayException(
        'Service KursusKu mengembalikan JSON yang tidak valid',
        { cause: error },
      );
    }
  }

  @All('{*path}')
  async proxy(@Req() req: Request, @Res() res: Response) {
    const rawUrl = req.originalUrl || req.url || '';
    const targetBase = this.resolveTarget(rawUrl);

    if (!targetBase) {
      return res.status(404).json({ message: 'Route tidak ditemukan di API Gateway' });
    }

    const targetUrl = `${targetBase}${rawUrl}`;
    const headers: Record<string, string> = {};

    if (req.headers['content-type']) {
      headers['content-type'] = String(req.headers['content-type']);
    }
    if (req.headers.authorization) {
      headers.authorization = String(req.headers.authorization);
    }

    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());

    try {
      const response = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: hasBody ? JSON.stringify(req.body ?? {}) : undefined,
      });

      const contentType = response.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      const text = await response.text();
      return res.status(response.status).send(text);
    } catch {
      return res.status(502).json({ message: `Gagal menghubungi service: ${targetBase}` });
    }
  }
}
