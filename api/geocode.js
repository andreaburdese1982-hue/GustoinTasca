

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      error: "Metodo non consentito"
    });
  }

  const address = req.query.q;

  if (typeof address !== "string" || !address.trim()) {
    return res.status(400).json({
      error: "Indirizzo mancante"
    });
  }

  if (address.length > 300) {
    return res.status(400).json({
      error: "Indirizzo troppo lungo"
    });
  }

  const apiKey = process.env.GEOAPIFY_API_KEY;

  if (!apiKey) {
    console.error("GEOAPIFY_API_KEY non configurata");
    return res.status(500).json({
      error: "Servizio geografico non configurato"
    });
  }

  try {
    const url = new URL(
      "https://api.geoapify.com/v1/geocode/search"
    );

    url.searchParams.set("text", address.trim());
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "5");
    url.searchParams.set("apiKey", apiKey);

    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      console.error("Geoapify HTTP:", response.status);

      return res.status(502).json({
        error: "Servizio geografico non disponibile"
      });
    }

    const data = await response.json();

    if (!Array.isArray(data.results)) {
      return res.status(502).json({
        error: "Risposta geografica non valida"
      });
    }

    const features = data.results
      .filter(
        item =>
          Number.isFinite(item.lat) &&
          Number.isFinite(item.lon)
      )
      .map(item => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [item.lon, item.lat]
        },
        properties: {
          name: item.formatted || "",
          city: item.city || "",
          country: item.country || "",
          postcode: item.postcode || ""
        }
      }));

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).json({
      type: "FeatureCollection",
      features
    });

  } catch (error) {
    console.error("Errore Geoapify:", error);

    return res.status(502).json({
      error: "Impossibile contattare il servizio geografico"
    });
  }
}
