import { buildApp } from "./app.ts";
import { addSamples } from "./samples.ts";
import { NoteStore } from "./store.ts";

const store = new NoteStore(process.env.NOTES_DB ?? "data/notes.db");
if (process.argv.includes("--samples")) addSamples(store);

const app = buildApp(store, { logger: { level: "warn" } });
const address = await app.listen({ host: "127.0.0.1", port: Number(process.env.PORT ?? 3001) });
console.log(`Notes API on ${address}`);
