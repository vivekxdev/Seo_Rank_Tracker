import Groq from "groq-sdk";

function getGroq() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY is not set in .env");
    return new Groq({ apiKey });
}

export async function analyzeSeoData(scrapedData) {
    try {
        const groq = getGroq();

        const prompt = `You are an expert SEO analyst. Analyze the following website data and return a JSON object only — no markdown, no explanation, just raw JSON.

Website URL: ${scrapedData.url}
Load Time: ${scrapedData.loadTime}ms
Status Code: ${scrapedData.statusCode}
Page Size: ${Math.round(scrapedData.pageSize / 1024)}KB
Word Count: ${scrapedData.wordCount}

META DATA:
- Title: "${scrapedData.metaData.title}" (${scrapedData.metaData.title.length} chars)
- Description: "${scrapedData.metaData.description}" (${scrapedData.metaData.description.length} chars)
- Canonical: "${scrapedData.metaData.canonical}"
- Robots: "${scrapedData.metaData.robots}"
- OG Title: "${scrapedData.metaData.ogTitle}"
- OG Description: "${scrapedData.metaData.ogDescription}"
- OG Image: "${scrapedData.metaData.ogImage}"
- Twitter Card: "${scrapedData.metaData.twitterCard}"
- Viewport: "${scrapedData.metaData.viewport}"
- Charset: "${scrapedData.metaData.charset}"

HEADINGS:
- H1: ${scrapedData.headings.h1} (texts: ${JSON.stringify(scrapedData.headings.h1Texts)})
- H2: ${scrapedData.headings.h2}
- H3: ${scrapedData.headings.h3}
- H4: ${scrapedData.headings.h4}
- H5: ${scrapedData.headings.h5}
- H6: ${scrapedData.headings.h6}

LINKS:
- Internal: ${scrapedData.links.internal}
- External: ${scrapedData.links.external}
- Total: ${scrapedData.links.total}

IMAGES:
- Total: ${scrapedData.images.total}
- Missing Alt Text: ${scrapedData.images.missingAlt}
- With Alt Text: ${scrapedData.images.withAlt}

PAGE CONTENT (first 3000 chars):
${scrapedData.bodyText}

Return ONLY this JSON structure:
{
  "overallScore": <0-100 integer>,
  "categories": {
    "seo": <0-100>,
    "performance": <0-100>,
    "accessibility": <0-100>,
    "bestPractices": <0-100>
  },
  "keywords": [
    { "word": "string", "count": <integer>, "density": <float> }
  ],
  "issues": [
    {
      "severity": "critical" | "warning" | "info",
      "category": "string",
      "message": "string",
      "recommendation": "string"
    }
  ]
}

Rules:
- overallScore: 0-100 based on all factors
- keywords: top 10 by frequency from page content
- issues: 5-15 items sorted by severity (critical first)
- severity must be exactly: "critical", "warning", or "info"
- Title 50-60 chars optimal, Description 150-160 chars optimal
- H1 should be exactly 1, all images need alt text
- Load time <3s good, must have viewport/charset/canonical`;

        const completion = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "llama-3.3-70b-versatile",
            temperature: 0.3,
            response_format: { type: "json_object" },
        });

        const text = completion.choices[0]?.message?.content || "";
        const analysis = JSON.parse(text);

        return { success: true, data: analysis };

    } catch (error) {
        console.error("Groq analysis error:", error.message);
        return { success: false, error: error.message || "An error occurred during SEO analysis." };
    }
}