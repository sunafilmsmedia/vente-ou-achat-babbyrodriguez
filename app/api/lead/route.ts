import { NextResponse } from "next/server";
import { computeScoring } from "@/lib/scoring";
import { regionNames } from "@/lib/fallbackReport";
import { BRAND } from "@/lib/brand";
import { sendCapiLead } from "@/lib/metaCapi";
import type { Answers, LeadPayload, LeadType } from "@/lib/types";

export const runtime = "nodejs";

interface IncomingBody extends Partial<LeadPayload> {
  answers?: Answers;
  leadType?: LeadType;
  fbclid?: string;
  fbc?: string;
  fbp?: string;
  // Identifiant partagé avec le pixel navigateur (déduplication CAPI)
  eventId?: string;
}

// Segmentation jour/nuit selon l'heure du Québec (America/Montreal).
// Le fuseau IANA gère l'heure avancée automatiquement.
//   Jour : 8 h → 20 h   Nuit : 20 h → 8 h
function quebecSegment(): {
  periode: "jour" | "nuit";
  lead_type: "lead_jour" | "lead_nuit";
  heureQuebec: number;
} {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Montreal",
    hour: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).format(new Date());
  const heureQuebec = parseInt(hourStr, 10);
  const jour = heureQuebec >= 8 && heureQuebec < 20;
  return {
    periode: jour ? "jour" : "nuit",
    lead_type: jour ? "lead_jour" : "lead_nuit",
    heureQuebec,
  };
}

export async function POST(req: Request) {
  let body: IncomingBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, phone, email, consent, answers, fbclid } = body;
  const leadType: LeadType = body.leadType ?? "vente_achat";

  if (!name || !email || !consent || !answers) {
    return NextResponse.json(
      { stored: false, error: "Missing required fields" },
      { status: 400 }
    );
  }

  const scoring = computeScoring(answers);
  // Prénom/nom saisis séparément (ContactForm) ; sinon on découpe le nom complet.
  const [nameFirst, ...nameRest] = name.trim().split(/\s+/);
  const firstName = body.firstName?.trim() || nameFirst || "";
  const lastName = body.firstName?.trim() ? (body.lastName?.trim() ?? "") : nameRest.join(" ");
  const villeActuelle = regionNames(answers.currentCity);
  const segment = quebecSegment();

  // Payload aplati pour mapping GHL direct + données brutes en complément.
  const payload = {
    source: BRAND.slug,
    receivedAt: new Date().toISOString(),

    leadType, // "vente_achat"

    // Segmentation horaire (heure du Québec, DST géré)
    periode: segment.periode,
    lead_type: segment.lead_type,
    heureQuebec: segment.heureQuebec,

    // Contact
    firstName,
    lastName,
    fullName: name,
    phone: phone ?? "",
    email,

    // Attribution pub Meta — toujours présent (vide si le lead ne vient pas
    // d'un clic sur une pub Facebook/Instagram).
    fbclid: fbclid ?? "",
    fbc: body.fbc ?? "",
    fbp: body.fbp ?? "",

    // Scoring
    netScore: scoring.netScore, // -100 (acheter avant) à +100 (vendre avant)
    verdict: scoring.verdict, // vendre_avant | acheter_avant | simultane

    // Projet
    reasonForChange: answers.reasonForChange ?? "",

    // Propriété actuelle
    currentPropertyType: answers.currentPropertyType ?? "",
    villeActuelle: villeActuelle.join(", "),
    currentPropertyValue: answers.currentPropertyValue ?? "",
    ownershipDuration: answers.ownershipDuration ?? "",

    // Situation financière
    needsSaleMoney: answers.needsSaleMoney ?? "",
    canCarryTwoMortgages: answers.canCarryTwoMortgages ?? "",

    // Priorité
    priority: answers.priority ?? "",

    // Données brutes
    lead: { name, phone, email },
    scoring,
    answers,
  };

  // Meta Conversions API — Lead serveur, dédupliqué avec le pixel via eventId.
  const capiPromise = sendCapiLead({
    eventId: body.eventId,
    email,
    phone,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    fbc: body.fbc,
    fbp: body.fbp,
    clientIp: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    userAgent: req.headers.get("user-agent") ?? undefined,
    sourceUrl: req.headers.get("referer") ?? undefined,
    customData: {
      content_category: "real_estate_sell_or_buy_first",
      verdict: scoring.verdict,
      currency: "CAD",
    },
  });

  const webhookUrl = process.env.CRM_WEBHOOK_URL;
  const webhookSecret = process.env.CRM_WEBHOOK_SECRET;

  if (webhookUrl) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (webhookSecret) headers["X-Webhook-Secret"] = webhookSecret;
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        console.error("[lead] Webhook returned", res.status);
      }
    } catch (err) {
      console.error("[lead] Webhook failed", err);
    }
  } else {
    console.log("[lead] Stored (no webhook configured):", JSON.stringify(payload));
  }

  await capiPromise;

  return NextResponse.json({ stored: true, verdict: scoring.verdict, leadType });
}
