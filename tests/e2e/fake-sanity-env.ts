// src/sanity/env.ts richiede queste variabili al caricamento: importare questo
// modulo prima di quelli dell'app. Valori finti, mai usati in rete.
process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ??= "test";
process.env.NEXT_PUBLIC_SANITY_DATASET ??= "test";
