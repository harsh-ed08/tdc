export interface Service {
  id: number | string;
  title: string;
  slug?: string;
  shortDescription?: string | null;
  featuredImageUrl?: string | null;
  heroDescription?: string | null;
}

interface PayloadCollection<T> {
  docs: T[];
}

const payloadUrl = (import.meta.env.PAYLOAD_CMS_URL || "http://127.0.0.1:3000").replace(/\/$/, "");

export async function getServices() {
  const useTitleFeed = import.meta.env.PAYLOAD_CMS_TITLE_FEED === "true";
  const url = new URL(`${payloadUrl}${useTitleFeed ? "/api/public-services" : "/api/services"}`);
  if (!useTitleFeed) {
    url.search = new URLSearchParams({
      limit: "100",
      depth: "0",
      sort: "-createdAt",
      "select[title]": "true",
      "select[slug]": "true",
      "select[shortDescription]": "true",
      "select[featuredImageUrl]": "true",
      "select[heroDescription]": "true",
    }).toString();
  }

  const headers = new Headers({ Accept: "application/json" });
  if (useTitleFeed && import.meta.env.PAYLOAD_CMS_PREVIEW_KEY) {
    headers.set("x-payload-preview-key", import.meta.env.PAYLOAD_CMS_PREVIEW_KEY);
  }
  const response = await fetch(url, { headers });

  if (!response.ok) {
    throw new Error(`Unable to load services: ${response.status} ${response.statusText}`);
  }

  const data = await response.json() as PayloadCollection<Service>;
  return data.docs;
}
