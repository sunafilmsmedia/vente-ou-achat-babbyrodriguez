"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { trackLeadWithMatching } from "../MetaPixel";
import { getFbclid, getFbCookies } from "@/lib/attribution";
import { trackStep } from "@/lib/track";
import { BRAND } from "@/lib/brand";
import type { Answers, Verdict } from "@/lib/types";

interface Props {
  answers: Answers;
  verdict: Verdict;
  onSubmitted: (result: { stored: boolean; firstName: string }) => void;
}

export default function ContactForm({ answers, verdict, onSubmitted }: Props) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eventId unique par formulaire (pixel + CAPI) : une reprise après erreur
  // réutilise le même, donc Meta ne compte qu'un seul Lead.
  const eventIdRef = useRef<string | null>(null);

  // Étape « coordonnées » : le formulaire de contact est affiché.
  useEffect(() => {
    trackStep("coordonnees");
  }, []);

  const handleSubmit = async () => {
    setError(null);
    if (!firstName.trim()) return setError("Su nombre es obligatorio.");
    if (!lastName.trim()) return setError("Su apellido es obligatorio.");
    if (!email.trim()) return setError("Su correo electrónico es obligatorio.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Formato de correo electrónico inválido.");
    }
    if (!phone.trim()) return setError("Su teléfono es obligatorio.");
    // Validation téléphone : au moins 10 chiffres (Amérique du Nord)
    if (phone.replace(/\D/g, "").length < 10) {
      return setError("Número de teléfono inválido.");
    }
    if (!consent) return setError("Por favor marque la casilla de consentimiento.");

    setSubmitting(true);

    // Lead navigateur envoyé tout de suite (le webhook CRM peut être lent),
    // avec le même eventId que la CAPI serveur → Meta déduplique.
    if (!eventIdRef.current) {
      eventIdRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `lead-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      trackLeadWithMatching(
        {
          email: email.trim(),
          phone: phone.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        },
        { content_category: "real_estate_sell_or_buy_first", verdict },
        eventIdRef.current
      );
    }

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${firstName.trim()} ${lastName.trim()}`,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          consent,
          answers,
          leadType: "vente_achat",
          fbclid: getFbclid(),
          ...getFbCookies(),
          eventId: eventIdRef.current,
        }),
      });
      const data = await res.json();

      trackStep("soumis");

      onSubmitted({
        stored: !!data.stored,
        firstName: firstName.trim(),
      });
    } catch {
      setError("Ocurrió un error. Inténtelo de nuevo en unos segundos.");
      setSubmitting(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="
        rounded-3xl p-6 sm:p-8
        glass-card
        shadow-[0_30px_80px_-30px_rgba(0,0,0,0.4)]
      "
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="w-1 h-1 rounded-full bg-[var(--color-gold)]" />
        <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-gold-soft)]">
          Desbloquear mi estrategia
        </span>
      </div>

      <h3 className="font-serif text-2xl sm:text-3xl text-[var(--color-brand-100)] leading-tight text-balance">
        ¿Dónde desea recibir su estrategia gratuita?
      </h3>
      <p className="mt-2 text-sm sm:text-base text-[var(--color-slate-400)] leading-relaxed">
        Recibirá aquí su estrategia completa, totalmente gratuita.
      </p>

      <div className="mt-6 space-y-3">
        <Field
          label="Correo electrónico"
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="maria@ejemplo.com"
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Nombre"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={setFirstName}
            placeholder="María"
          />
          <Field
            label="Apellido"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={setLastName}
            placeholder="Pérez"
          />
        </div>
        <Field
          label="Teléfono"
          required
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={setPhone}
          placeholder="(514) 555-0123"
          helper="Para que un agente pueda contactarle rápidamente."
        />
      </div>

      <label className="flex items-start gap-3 cursor-pointer group select-none mt-5">
        <span className="relative shrink-0 mt-0.5">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="peer sr-only"
          />
          <span className="block w-5 h-5 rounded-md border border-[var(--color-slate-accent)]/40 bg-white/60 peer-checked:bg-[var(--color-gold)] peer-checked:border-[var(--color-gold-soft)] transition-colors" />
          <svg
            className="absolute inset-0 m-auto w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M2 6.5L4.5 9L10 3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-xs sm:text-sm text-[var(--color-slate-400)] leading-relaxed">
          Acepto que {BRAND.teamName} me envíe mi estrategia gratuita
          y pueda contactarme respecto a mi proyecto.
        </span>
      </label>

      {error && <p className="mt-3 text-sm text-rose-600 text-center">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={submitting}
        className="
          mt-6 w-full
          inline-flex items-center justify-center gap-2
          px-6 py-4 rounded-full text-base font-semibold
          bg-gradient-to-b from-[var(--color-gold-soft)] to-[var(--color-gold)]
          text-white
          shadow-[0_15px_40px_-10px_rgba(0,0,0,0.55)]
          hover:shadow-[0_20px_50px_-10px_rgba(0,0,0,0.7)]
          disabled:opacity-60 disabled:cursor-not-allowed
          transition-all
        "
      >
        {submitting ? (
          <>
            <Spinner /> Enviando…
          </>
        ) : (
          <>
            Ver mis resultados
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 10h10M11 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </>
        )}
      </button>
    </motion.section>
  );
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  helper?: string;
}

function Field({ label, value, onChange, placeholder, type = "text", required, autoComplete, helper }: FieldProps) {
  return (
    <div>
      <label className="block">
        <span className="text-[11px] uppercase tracking-wider text-[var(--color-slate-500)] mb-1.5 block">
          {label} {required && <span className="text-[var(--color-gold)]">*</span>}
        </span>
        <input
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="
            w-full glass-card rounded-xl px-4 py-3
            text-[var(--color-brand-100)] placeholder:text-[var(--color-slate-600)]
            focus:outline-none focus:border-[var(--color-gold)]/50
            transition-colors
            text-base
          "
        />
      </label>
      {helper && <p className="text-[11px] text-[var(--color-slate-500)] mt-1.5">{helper}</p>}
    </div>
  );
}
