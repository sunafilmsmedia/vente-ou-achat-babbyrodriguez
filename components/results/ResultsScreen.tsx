"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { brokersInlineNames } from "@/lib/brand";
import type { AnalyzeResponse, Answers, ScoringFactor, Verdict } from "@/lib/types";
import CoordinationBlock from "./CoordinationBlock";
import ContactForm from "./ContactForm";

interface Props {
  analyze: AnalyzeResponse;
  answers: Answers;
  onRestart: () => void;
}

type SubmissionState =
  | { kind: "pending" }
  | { kind: "done"; stored: boolean; firstName: string };

const VERDICT_BADGE: Record<Verdict, { label: string; color: string; bg: string; ring: string }> = {
  vendre_avant: {
    label: "Vender antes de comprar",
    color: "text-[var(--color-gold-soft)]",
    bg: "bg-[var(--color-gold)]/10",
    ring: "ring-[var(--color-gold)]/30",
  },
  acheter_avant: {
    label: "Comprar antes de vender",
    color: "text-black",
    bg: "bg-black/10",
    ring: "ring-black/30",
  },
  simultane: {
    label: "Estrategia combinada",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/30",
  },
};

export default function ResultsScreen({ analyze, answers, onRestart }: Props) {
  const { scoring, report } = analyze;
  const badge = VERDICT_BADGE[scoring.verdict];
  const [submission, setSubmission] = useState<SubmissionState>({ kind: "pending" });

  // Tant que les coordonnées ne sont pas soumises, tout le contenu reste
  // bloqué derrière le ContactForm — le verdict n'est pas visible.
  if (submission.kind === "pending") {
    return (
      <div className="min-h-screen px-5 sm:px-8 py-12 sm:py-16 max-w-xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center"
        >
          {/* Icône cadenas avec halo */}
          <div className="relative mx-auto mb-7 w-16 h-16">
            <div className="absolute inset-0 rounded-full bg-[var(--color-gold)]/20 blur-xl" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[var(--color-gold-soft)] to-[var(--color-gold)] flex items-center justify-center shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)]">
              <svg className="w-7 h-7 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="9" width="12" height="9" rx="2" />
                <path d="M7 9V6.5C7 4.8 8.3 3.5 10 3.5C11.7 3.5 13 4.8 13 6.5V9" />
              </svg>
            </div>
          </div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-[var(--color-brand-300)] mb-3">
            Estrategia completa disponible
          </p>
          <h1 className="display-title text-[1.9rem] sm:text-5xl text-[var(--color-brand-100)] text-balance">
            Su estrategia está lista.
          </h1>
        </motion.div>

        <div className="mt-10">
          <ContactForm
            answers={answers}
            verdict={scoring.verdict}
            onSubmitted={(r) => setSubmission({ kind: "done", ...r })}
          />
        </div>

        <div className="mt-10 text-center">
          <button
            onClick={onRestart}
            className="text-xs text-[var(--color-slate-500)] hover:text-[var(--color-brand-200)] transition-colors"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-5 sm:px-8 py-10 sm:py-14 max-w-3xl mx-auto w-full">
      {/* Verdict badge */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex justify-center mb-8"
      >
        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full ${badge.bg} ring-1 ${badge.ring}`}>
          <span className={`w-2 h-2 rounded-full ${badge.color.replace("text-", "bg-")}`} />
          <span className={`text-xs font-medium tracking-wide ${badge.color}`}>{badge.label}</span>
        </div>
      </motion.div>

      {/* Verdict + résumé */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="text-center mb-10"
      >
        <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--color-slate-500)] mb-3">Su estrategia inmobiliaria</p>
        <h1 className="display-title text-[1.8rem] sm:text-5xl lg:text-6xl text-[var(--color-brand-100)] text-balance">
          {report.headline}
        </h1>
      </motion.div>

      {/* Jauge bipolaire */}
      <StrategyGauge netScore={scoring.netScore} verdict={scoring.verdict} />

      {/* Avantages de la stratégie recommandée */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="
          relative overflow-hidden
          rounded-3xl p-7 sm:p-9 mt-6
          glass-card
          shadow-[0_30px_80px_-30px_rgba(0,0,0,0.4)]
        "
      >
        <div className="absolute -top-24 -right-24 w-60 h-60 rounded-full bg-[var(--color-gold)]/10 blur-3xl" />
        <div className="relative">
          <p className="text-sm sm:text-base text-[var(--color-brand-100)] font-medium leading-relaxed mb-5">
            {report.summary}
          </p>
          <ul className="space-y-3">
            {report.benefits.map((b, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.4 + i * 0.08 }}
                className="flex items-start gap-3"
              >
                <span className="shrink-0 mt-1 w-4 h-4 rounded-full bg-[var(--color-gold)]/20 flex items-center justify-center">
                  <svg className="w-2.5 h-2.5 text-[var(--color-gold-soft)]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M4 10L8 14L16 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="text-sm sm:text-base text-[var(--color-brand-200)] leading-relaxed">{b}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>

      {/* Confirmation — coordonnées soumises juste avant d'afficher la stratégie */}
      <ConfirmationBlock stored={submission.stored} firstName={submission.firstName} />

      {/* Outils pour coordonner la vente et l'achat */}
      <CoordinationBlock />

      {/* Donnée de marché */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.55 }}
        className="
          mt-12
          rounded-2xl
          bg-gradient-to-br from-[var(--color-gold)]/10 to-[var(--color-gold)]/5
          border border-[var(--color-gold)]/25
          p-5 sm:p-6
        "
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-9 h-9 rounded-full bg-[var(--color-gold)]/15 flex items-center justify-center">
            <svg className="w-4 h-4 text-[var(--color-brand-300)]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 17V9L10 3L17 9V17H12V12H8V17Z" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[var(--color-brand-300)] mb-1.5">
              Dato del mercado
            </p>
            <p className="text-sm sm:text-base text-[var(--color-brand-100)] leading-relaxed">
              {report.marketInsight}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Facteurs détectés */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.65 }}
        className="mt-10"
      >
        <h3 className="text-xs uppercase tracking-[0.18em] text-[var(--color-slate-500)] mb-4">
          Factores detectados
        </h3>
        <ul className="space-y-2">
          {scoring.factors.map((f, i) => (
            <FactorRow key={i} factor={f} />
          ))}
        </ul>
      </motion.section>

      {/* Prochaines étapes */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.75 }}
        className="mt-12"
      >
        <h3 className="text-xs uppercase tracking-[0.18em] text-[var(--color-slate-500)] mb-5">
          Próximos pasos
        </h3>
        <ol className="space-y-3">
          {report.steps.map((s, i) => (
            <li key={i} className="glass-card rounded-2xl p-4 sm:p-5 flex gap-4">
              <span className="
                shrink-0 w-8 h-8 rounded-full
                bg-gradient-to-br from-[var(--color-gold-soft)] to-[var(--color-gold)]
                flex items-center justify-center
                font-serif text-white text-sm
                shadow-[0_6px_18px_-4px_rgba(0,0,0,0.5)]
              ">
                {i + 1}
              </span>
              <div>
                <p className="font-medium text-[var(--color-brand-100)]">{s.title}</p>
                <p className="text-sm text-[var(--color-slate-400)] mt-1 leading-relaxed">{s.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      {/* Avis */}
      <p className="mt-10 text-[11px] text-[var(--color-slate-500)] leading-relaxed">
        Esta recomendación se basa únicamente en sus respuestas — no reemplaza la opinión de
        un agente inmobiliario o de un prestamista hipotecario, quien validará su situación
        real antes de cualquier decisión.
      </p>

      {/* Footer */}
      <div className="mt-10 mb-24 sm:mb-12 text-center">
        <button
          onClick={onRestart}
          className="text-sm text-[var(--color-slate-400)] hover:text-[var(--color-brand-200)] transition-colors underline underline-offset-4 decoration-black/25 hover:decoration-[var(--color-brand-400)]"
        >
          Rehacer la prueba
        </button>
        <p className="mt-6 text-[10px] text-[var(--color-slate-600)] uppercase tracking-[0.2em]">
          Estrategia {analyze.generatedBy === "claude" ? "IA" : "determinista"}
        </p>
      </div>
    </div>
  );
}

// Jauge bipolaire : "Acheter avant" (gauche, -100) ↔ "Vendre avant" (droite, +100).
function StrategyGauge({ netScore, verdict }: { netScore: number; verdict: Verdict }) {
  const pct = Math.min(100, Math.max(0, (netScore + 100) / 2));
  const note =
    verdict === "vendre_avant"
      ? "Sus respuestas se inclinan claramente hacia vender primero."
      : verdict === "acheter_avant"
      ? "Sus respuestas se inclinan claramente hacia comprar primero."
      : "Sus respuestas están bastante equilibradas — ambas opciones se coordinan bien.";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="
        relative overflow-hidden
        rounded-3xl p-7 sm:p-9
        glass-card-light
        shadow-[0_30px_80px_-30px_rgba(0,0,0,0.5)]
      "
    >
      <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-[var(--color-gold)]/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full bg-black/5 blur-3xl" />

      <div className="relative">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--color-brand-300)] text-center">
          Dónde se ubica usted
        </p>

        <div className="mt-6 relative h-2.5 w-full rounded-full overflow-hidden bg-gradient-to-r from-black/25 via-black/10 to-[var(--color-gold)]">
          <motion.div
            initial={{ left: "50%" }}
            animate={{ left: `${pct}%` }}
            transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-black ring-4 ring-white/70 shadow-[0_6px_16px_-2px_rgba(0,0,0,0.5)]"
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] sm:text-xs font-medium">
          <span className="text-black/75">Comprar antes</span>
          <span className="text-[var(--color-slate-400)]">Simultáneo</span>
          <span className="text-[var(--color-brand-300)]">Vender antes</span>
        </div>

        <p className="mt-6 text-sm text-[var(--color-brand-200)] text-center">{note}</p>
      </div>
    </motion.div>
  );
}

function FactorRow({ factor }: { factor: ScoringFactor }) {
  const dot =
    factor.tone === "vendre"
      ? "bg-[var(--color-gold)]"
      : factor.tone === "acheter"
      ? "bg-black"
      : "bg-[var(--color-slate-400)]";
  return (
    <li className="flex items-center gap-3 text-sm">
      <span className={`shrink-0 w-2 h-2 rounded-full ${dot}`} />
      <span className="text-[var(--color-slate-300)]">{factor.label}</span>
    </li>
  );
}

function ConfirmationBlock({ stored, firstName }: { stored: boolean; firstName: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`
        mt-8 rounded-3xl p-6 sm:p-8
        ${stored
          ? "bg-gradient-to-br from-emerald-400/20 to-emerald-200/10 border border-emerald-500/30"
          : "bg-gradient-to-br from-[var(--color-gold)]/10 to-transparent border border-[var(--color-gold)]/30"}
      `}
    >
      {stored ? (
        <>
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7L10 3L17 7M3 7V15A2 2 0 0 0 5 17H15A2 2 0 0 0 17 15V7M3 7L10 11L17 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="font-serif text-xl sm:text-2xl text-[var(--color-brand-100)]">
              Gracias {firstName}, su estrategia está confirmada.
            </p>
          </div>
          <p className="text-sm sm:text-base text-[var(--color-slate-300)] leading-relaxed">
            Recibirá esta recomendación por correo electrónico en los próximos minutos, y{" "}
            {brokersInlineNames()} se pondrá en contacto con usted para validar su situación.
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-[var(--color-gold)]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M10 2 L17 6 L17 11 C17 14.5 14 17.5 10 18 C6 17.5 3 14.5 3 11 L3 6 Z" strokeLinejoin="round" />
              <path d="M7 10 L9.5 12.5 L14 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="font-serif text-xl sm:text-2xl text-[var(--color-gold-soft)]">
              Sus datos no fueron conservados.
            </p>
          </div>
          <p className="text-sm sm:text-base text-[var(--color-gold-soft)]/85 leading-relaxed">
            Su estrategia permanece visible aquí. Vuelva cuando quiera hablar con alguien sobre
            su situación.
          </p>
        </>
      )}
    </motion.div>
  );
}
