export const dynamic = "force-dynamic";

export async function GET() {
  const publisherId = process.env.ADSENSE_PUBLISHER_ID;
  if (!publisherId || !/^pub-[0-9]{10,20}$/.test(publisherId)) {
    return new Response("AdSense publisher record is not configured.\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
