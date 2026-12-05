import { Suspense } from "react";
import { connection } from "next/server";

type Article = { id: number; documentId: string; title: string; body?: string };

type CmsResult =
  | { ok: true; articles: Article[] }
  | { ok: false; error: string };

async function getArticles(): Promise<CmsResult> {
  // Wait for a real visitor request. This keeps Strapi calls out of `npm run build`,
  // so the build never needs Strapi to be running.
  await connection();

  const base = process.env.STRAPI_URL ?? "http://127.0.0.1:1337";
  const token = process.env.STRAPI_API_TOKEN;

  try {
    const res = await fetch(`${base}/api/articles?sort=createdAt:desc`, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      return { ok: false, error: `Strapi answered with HTTP ${res.status}` };
    }
    const json = (await res.json()) as { data: Article[] };
    return { ok: true, articles: json.data };
  } catch (err) {
    return { ok: false, error: `Could not reach Strapi at ${base} (${String(err)})` };
  }
}

async function Articles() {
  const result = await getArticles();

  if (!result.ok) {
    return <p style={{ color: "crimson" }}>CMS problem: {result.error}</p>;
  }
  if (result.articles.length === 0) {
    return (
      <p>
        Connected to Strapi, but there are no published articles yet. Add one in
        the Strapi admin and click Publish.
      </p>
    );
  }
  return (
    <ul>
      {result.articles.map((a) => (
        <li key={a.documentId}>
          <strong>{a.title}</strong>
          {a.body ? <div>{a.body}</div> : null}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main style={{ maxWidth: 640, margin: "4rem auto", padding: "0 1rem", fontFamily: "sans-serif" }}>
      <h1>Next.js + Strapi test</h1>
      <p>This page is rendered on the server, which fetches its content from Strapi.</p>
      <Suspense fallback={<p>Loading articles…</p>}>
        <Articles />
      </Suspense>
    </main>
  );
}
