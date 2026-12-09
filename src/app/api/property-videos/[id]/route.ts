import { NextResponse, type NextRequest } from "next/server";
import { ensureSchema, getSql } from "@/lib/server/db";
import { serverErrorResponse } from "@/lib/server/session";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^vid_[\w-]{8,40}$/.test(id)) {
    return NextResponse.json({ message: "Video not found" }, { status: 404 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT content_type, octet_length(data)::int AS size
      FROM property_videos
      WHERE id = ${id}
      LIMIT 1
    `) as { content_type: string; size: number }[];

    if (!rows[0]) {
      return NextResponse.json({ message: "Video not found" }, { status: 404 });
    }

    const { content_type: contentType, size } = rows[0];
    const range = request.headers.get("range");
    let start = 0;
    let end = size - 1;
    let partial = false;

    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      }
      if (!match[1]) {
        const suffixLength = Number(match[2]);
        if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
          return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
        }
        start = Math.max(0, size - suffixLength);
      } else {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : size - 1;
      }
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        end < start ||
        start >= size
      ) {
        return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      }
      end = Math.min(end, size - 1);
      partial = true;
    }

    const length = end - start + 1;
    const dataRows = partial
      ? ((await sql`
          SELECT encode(substring(data FROM ${start + 1} FOR ${length}), 'base64') AS data
          FROM property_videos WHERE id = ${id} LIMIT 1
        `) as { data: string }[])
      : ((await sql`
          SELECT encode(data, 'base64') AS data
          FROM property_videos WHERE id = ${id} LIMIT 1
        `) as { data: string }[]);
    if (!dataRows[0]) return NextResponse.json({ message: "Video not found" }, { status: 404 });

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Length": String(length),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    if (partial) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    return new NextResponse(Buffer.from(dataRows[0].data, "base64"), {
      status: partial ? 206 : 200,
      headers,
    });
  } catch (error) {
    return serverErrorResponse("property-videos", error);
  }
}
