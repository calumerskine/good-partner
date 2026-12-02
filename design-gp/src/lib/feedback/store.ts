// Where a lab's notes are kept: one JSON document per lab.
// On Vercel, and locally once `vercel env pull` has run, that is a private Blob store, written with an ETag
// check so two writers cannot lose each other's note (model.mjs `update` retries). With no Blob credentials
// and off Vercel it is a file under design-gp/.feedback/, so the lab can be worked on with nothing set up.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { emptyDoc, FeedbackError, type Doc, type Driver } from "./model.mjs";

const hasBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const storeKind = () => (hasBlob() ? "blob" : process.env.VERCEL ? "none" : "file");

function blobDriver(lab: string): Driver {
  const path = `lab-feedback/${lab}.json`;
  return {
    async read() {
      try {
        const res = await get(path, { access: "private", useCache: false });
        if (!res || res.statusCode !== 200) return { doc: emptyDoc(lab), etag: null };
        // A compressed read comes back with a weak ETag (W/"…"), which a conditional write refuses: the strong form is the same hash.
        return { doc: JSON.parse(await new Response(res.stream).text()) as Doc, etag: res.blob.etag.replace(/^W\//, "") };
      } catch (e) {
        if (e instanceof BlobNotFoundError) return { doc: emptyDoc(lab), etag: null };
        throw e;
      }
    },
    async write(doc, etag) {
      const opts = { access: "private" as const, contentType: "application/json", addRandomSuffix: false };
      try {
        // No ETag means the document did not exist at the read: create it, and lose to anyone who created it first.
        await put(path, JSON.stringify(doc), etag ? { ...opts, ifMatch: etag } : { ...opts, allowOverwrite: false });
        return true;
      } catch (e) {
        if (e instanceof BlobPreconditionFailedError) return false;
        if (!etag && e instanceof BlobError && /already exists/i.test(e.message)) return false;
        throw e;
      }
    },
  };
}

function fileDriver(lab: string): Driver {
  const dir = join(process.cwd(), ".feedback"), path = join(dir, `${lab}.json`);
  const current = async () => {
    try { const raw = await readFile(path, "utf8"); return { raw, etag: createHash("sha1").update(raw).digest("hex") }; }
    catch { return { raw: null, etag: null }; }
  };
  return {
    async read() { const { raw, etag } = await current(); return { doc: raw ? (JSON.parse(raw) as Doc) : emptyDoc(lab), etag }; },
    async write(doc, etag) {
      if ((await current()).etag !== etag) return false;
      await mkdir(dir, { recursive: true });
      await writeFile(`${path}.tmp`, JSON.stringify(doc, null, 2));
      await rename(`${path}.tmp`, path);
      return true;
    },
  };
}

export function driverFor(lab: string): Driver {
  const kind = storeKind();
  if (kind === "none") throw new FeedbackError(503, "Feedback is not set up: no store is connected to this deployment");
  return kind === "blob" ? blobDriver(lab) : fileDriver(lab);
}
