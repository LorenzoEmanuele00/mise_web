import "./fake-sanity-env";
import { expect, test } from "@playwright/test";
import { encodeSignatureHeader, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { footerContacts } from "../../src/lib/contacts";
import { buildSubmission } from "../../src/lib/submissions";
import { POST } from "../../src/app/api/revalidate/route";
import sitemap from "../../src/app/sitemap";
import { client } from "../../src/sanity/lib/client";

// Nessun test scrive su Sanity: si verificano funzioni e handler in isolamento.

test.describe("invii dei form", () => {
  test("hanno un _id con punto, quindi privato anche in un dataset pubblico", () => {
    const doc = buildSubmission("contactSubmission", { nome: "Prova" });

    expect(doc._id).toMatch(/^submission\.[0-9a-f-]{36}$/);
    expect(doc._type).toBe("contactSubmission");
    expect(doc.nome).toBe("Prova");
    expect(Date.parse(doc.createdAt)).not.toBeNaN();
  });

  test("ogni invio ha un _id diverso", () => {
    const first = buildSubmission("volunteerSubmission", {});
    const second = buildSubmission("volunteerSubmission", {});

    expect(first._id).not.toBe(second._id);
  });
});

test.describe("contatti del footer", () => {
  test("senza impostazioni non inventa telefono, indirizzo o codice fiscale", () => {
    const contacts = footerContacts(null);

    expect(contacts.phone).toBeUndefined();
    expect(contacts.addressLines).toEqual([]);
    expect(contacts.taxCode).toBeUndefined();
    expect(contacts.email).toBe("info@misericordiadigello.it");
  });

  test("usa i valori del CMS e spezza l'indirizzo in righe", () => {
    const contacts = footerContacts({
      address: "Via Vecchia Montanina, 11 - 51100 Pistoia",
      phone: "0573 402737",
      codiceFiscale: "01269430474",
    });

    expect(contacts.addressLines).toEqual([
      "Via Vecchia Montanina, 11",
      "51100 Pistoia",
    ]);
    expect(contacts.phone).toBe("0573 402737");
    expect(contacts.taxCode).toBe("01269430474");
  });
});

test("la descrizione di /contatti colloca la sede a Pistoia", async ({
  page,
}) => {
  await page.goto("/contatti");
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content");

  expect(description).toContain("Pistoia");
  expect(description).not.toContain("(PI)");
});

test("il webhook attende la consistenza di Sanity prima di rispondere", async () => {
  const secret = "segreto-di-test";
  process.env.SANITY_WEBHOOK_SECRET = secret;

  // Tipo ignorato: la route risponde senza chiamare revalidateTag.
  const body = JSON.stringify({ _type: "contactSubmission" });
  const signature = await encodeSignatureHeader(body, Date.now(), secret);
  const request = new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers: { [SIGNATURE_HEADER_NAME]: signature },
    body,
  });

  const startedAt = Date.now();
  const response = await POST(request as Parameters<typeof POST>[0]);

  expect(response.status).toBe(200);
  expect(Date.now() - startedAt).toBeGreaterThanOrEqual(2500);
});

test("il client Sanity legge senza CDN, per non mettere in cache dati vecchi", async () => {
  expect(client.config().useCdn).toBe(false);
});

test("la sitemap si rigenera quando cambiano news o servizi", async () => {
  const tags: string[] = [];
  const originalFetch = client.fetch;
  client.fetch = (async (
    _query: string,
    _params?: unknown,
    options?: { next?: { tags?: string[] } },
  ) => {
    tags.push(...(options?.next?.tags ?? []));
    return [];
  }) as unknown as typeof client.fetch;

  try {
    await sitemap();
  } finally {
    client.fetch = originalFetch;
  }

  expect(tags.sort()).toEqual(["post", "servizio"]);
});
