import { NextResponse } from "next/server";

const DISCORD_API_BASE = "https://discord.com/api/v10";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo JSON inválido." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const requestBody = body as {
    botToken?: unknown;
    channelId?: unknown;
    payload?: unknown;
  };
  if (
    typeof requestBody.botToken !== "string" ||
    !requestBody.botToken.trim() ||
    requestBody.botToken.length > 512
  ) {
    return NextResponse.json({ error: "Token do bot inválido." }, { status: 400 });
  }
  if (
    typeof requestBody.channelId !== "string" ||
    !/^\d{17,20}$/.test(requestBody.channelId)
  ) {
    return NextResponse.json({ error: "ID de canal inválido." }, { status: 400 });
  }
  if (
    typeof requestBody.payload !== "object" ||
    requestBody.payload === null ||
    Array.isArray(requestBody.payload)
  ) {
    return NextResponse.json({ error: "Payload da mensagem inválido." }, { status: 400 });
  }

  try {
    const discordResponse = await fetch(
      `${DISCORD_API_BASE}/channels/${requestBody.channelId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bot ${requestBody.botToken.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody.payload),
        cache: "no-store",
      },
    );
    const responseText = await discordResponse.text();
    let responseData: unknown;
    try {
      responseData = responseText ? JSON.parse(responseText) : {};
    } catch {
      responseData = { message: responseText };
    }

    if (!discordResponse.ok) {
      const message =
        typeof responseData === "object" &&
        responseData !== null &&
        "message" in responseData &&
        typeof responseData.message === "string"
          ? responseData.message
          : `O Discord respondeu com HTTP ${discordResponse.status}.`;
      return NextResponse.json(
        { error: message },
        {
          status: discordResponse.status,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(responseData, {
      status: discordResponse.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível conectar à API do Discord." },
      { status: 502 },
    );
  }
}
