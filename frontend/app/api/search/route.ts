import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const SOLR_URL = process.env.SOLR_URL || "http://solr:8983";
const SOLR_CORE = process.env.SOLR_CORE || "news_core";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q") || "*:*";
    const category = searchParams.get("category");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    // Build filter queries
    const fq: string[] = [];

    if (category) {
      fq.push(`category:"${category}"`);
    }

    if (dateFrom || dateTo) {
      const from = dateFrom || "*";
      const to = dateTo || "*";
      fq.push(`date:[${from} TO ${to}]`);
    }

    let solrQuery =
      `${SOLR_URL}/solr/${SOLR_CORE}/select?` +
      `defType=edismax&` +
      `q=${encodeURIComponent(query)}&` +
      `qf=headline^2 short_description category authors&` +
      `wt=json&` +
      `rows=20`;

    // Add filter queries (each fq parameter separately)
    fq.forEach((filter) => {
      solrQuery += `&fq=${encodeURIComponent(filter)}`;
    });

    const response = await axios.get(solrQuery);
    return NextResponse.json(response.data);
  } catch (error) {
    console.error("Solr query error:", error);
    // More detailed error logging
    if (axios.isAxiosError(error)) {
      console.error("Axios error details:", {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status,
      });
    }
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
        details: axios.isAxiosError(error) ? error.response?.data : undefined,
      },
      { status: 500 }
    );
  }
}
