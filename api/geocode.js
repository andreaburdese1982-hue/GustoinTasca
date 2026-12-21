
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Metodo non consentito' });
  }

  const address = req.query.q;

  if (typeof address !== 'string' || !address.trim()) {
    return res.status(400).json({ error: 'Indirizzo mancante' });
  }

  if (address.length > 300) {
    return res.status(400).json({ error: 'Indirizzo troppo lungo' });
  }

  try {
    const url = new URL('https://photon.komoot.io/api/');
    url.searchParams.set('q', address.trim());
    url.searchParams.set('limit', '5');

    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      return res.status(502).json({
        error: 'Servizio geografico temporaneamente non disponibile'
      });
    }

    const data = await response.json();

    if (!Array.isArray(data.features)) {
      return res.status(502).json({
        error: 'Risposta del servizio geografico non valida'
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      features: data.features
    });

  } catch (error) {
    console.error('Errore geocodifica:', error);

    return res.status(502).json({
      error: 'Impossibile contattare il servizio geografico'
    });
  }
}
