import { GatewayController } from './gateway.controller';

describe('GatewayController', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(['v1', 'v2'])(
    'composes registration, course, and participant data for %s',
    async (version) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 8, pesertaId: 3, kursusId: 12 })),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 12,
            jadwal: 'Senin 19:00',
            silabus: 'Materi dasar',
            materi: 'Materi dasar',
            kuota: 7,
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 3 })));
    vi.stubGlobal('fetch', fetchMock);

    const controller = new GatewayController();
    const result = await controller.getPendaftaranLengkap(8, {
      path: `/${version}/pendaftaran/8/lengkap`,
      headers: { authorization: 'Bearer token' },
    });

    expect(result).toEqual({
      pendaftaran: {
        id: 8,
        pesertaId: 3,
        kursusId: 12,
        jadwalKelas: 'Senin 19:00',
      },
      kursus: {
        id: 12,
        jadwal: 'Senin 19:00',
        silabus: 'Materi dasar',
        materi: 'Materi dasar',
        kuota: 7,
      },
      peserta: { id: 3 },
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `http://127.0.0.1:3003/${version}/pendaftaran/8`,
      { headers: { authorization: 'Bearer token' } },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `http://127.0.0.1:3001/${version}/kursus/12`,
      { headers: undefined },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      `http://127.0.0.1:3002/${version}/peserta/3`,
      { headers: { authorization: 'Bearer token' } },
    );
    },
  );
});
