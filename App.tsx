import React, { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Bell, BookOpen, LogOut, X } from "lucide-react";
import shieldUrl from "container:///mnt/data/src/assets/a545e441b3d7a01c-img-u7536087521324137144-1.png";

type ApiArgs = Record<string, unknown>;

async function callApi(action: string, args: ApiArgs) {
  const response = await fetch("actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) {
    throw new Error(typeof payload?.error === "string" ? payload.error : "La connexion au service est indisponible.");
  }
  return payload?.data;
}

type Currency = "CDF" | "USD";
type Period = "Mensuel" | "Annuel";
type StoredStatus = "Actif" | "Suspendu";

type School = {
  slug: string;
  name: string;
  fee: number;
  currency: Currency;
  period: Period;
  status: StoredStatus;
  expiryDate: string;
  recordId?: string | null;
};

type JournalEntry = {
  id: string;
  schoolName: string;
  oldFee: number;
  oldCurrency: Currency;
  oldPeriod: Period;
  newFee: number;
  newCurrency: Currency;
  newPeriod: Period;
  reason: string;
  actor: string;
  at: string;
};

type Draft = { amount: string; currency: Currency; period: Period; reason: string };

function isoInDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysUntil(dateStr: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function formatAmount(value: number, currency: Currency) {
  const formatted = new Intl.NumberFormat("fr-CD", { maximumFractionDigits: 0 }).format(value);
  return `${formatted} ${currency}`;
}

function formatDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  return new Intl.DateTimeFormat("fr-CD", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("fr-CD", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}

const SEED_SCHOOLS: School[] = [
  { slug: "saint-joseph", name: "École Saint-Joseph", fee: 150000, currency: "CDF", period: "Mensuel", status: "Actif", expiryDate: isoInDays(8) },
  { slug: "les-acacias", name: "École Les Acacias", fee: 250, currency: "USD", period: "Annuel", status: "Actif", expiryDate: isoInDays(20) },
  { slug: "la-lumiere", name: "École La Lumière", fee: 120000, currency: "CDF", period: "Mensuel", status: "Actif", expiryDate: isoInDays(90) },
];

const ADMIN_EMAIL = "admin@schoolmanager.cd";

export default function App() {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [adminExists, setAdminExists] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  const [view, setView] = useState<"schools" | "journal">("schools");
  const [schoolRecords, setSchoolRecords] = useState<Array<{ id: string; value: any }>>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ amount: "", currency: "CDF", period: "Mensuel", reason: "" });
  const [formError, setFormError] = useState("");
  const [confirming, setConfirming] = useState<{ school: School; draft: Draft; amount: number } | null>(null);
  const [saveError, setSaveError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadAdmin() {
      try {
        const data = await callApi("records.list", { collection: "admin_accounts" });
        if (!cancelled && Array.isArray(data?.records)) setAdminExists(data.records.length > 0);
      } catch {
        if (!cancelled) setAdminExists(false);
      }
    }
    loadAdmin();
    return () => { cancelled = true; };
  }, []);

  async function reloadRecords() {
    setLoadingData(true);
    try {
      const [schoolsData, journalData] = await Promise.all([
        callApi("records.list", { collection: "school_subscriptions" }),
        callApi("records.list", { collection: "subscription_journal" }),
      ]);
      if (Array.isArray(schoolsData?.records)) setSchoolRecords(schoolsData.records);
      if (Array.isArray(journalData?.records)) {
        const entries = journalData.records
          .map((r: any) => ({ id: String(r.id), ...(r.value || {}) }))
          .filter((e: any) => typeof e.schoolName === "string" && typeof e.at === "string")
          .sort((a: any, b: any) => String(b.at).localeCompare(String(a.at)));
        setJournal(entries as JournalEntry[]);
      }
      setDataError("");
    } catch (e) {
      setDataError("Les données enregistrées n’ont pas pu être chargées. Vos modifications ne seront pas enregistrées tant que le service est indisponible.");
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (loggedIn) reloadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedIn]);

  const schools: School[] = useMemo(() => {
    const bySlug = new Map<string, School>();
    SEED_SCHOOLS.forEach((s) => bySlug.set(s.slug, { ...s }));
    schoolRecords.forEach((r) => {
      const v = r.value || {};
      if (typeof v.slug !== "string") return;
      const existing = bySlug.get(v.slug);
      bySlug.set(v.slug, {
        slug: v.slug,
        name: typeof v.name === "string" ? v.name : existing?.name || v.slug,
        fee: typeof v.fee === "number" ? v.fee : existing?.fee ?? 0,
        currency: v.currency === "USD" ? "USD" : "CDF",
        period: v.period === "Annuel" ? "Annuel" : "Mensuel",
        status: v.status === "Suspendu" ? "Suspendu" : "Actif",
        expiryDate: typeof v.expiryDate === "string" ? v.expiryDate : existing?.expiryDate || isoInDays(30),
        recordId: String(r.id),
      });
    });
    return Array.from(bySlug.values());
  }, [schoolRecords]);

  const effectiveStatus = (s: School) => {
    if (s.status === "Suspendu") return "Suspendu";
    return daysUntil(s.expiryDate) < 0 ? "Expiré" : "Actif";
  };

  const alerts = useMemo(() => {
    return schools.filter((s) => {
      if (s.status === "Suspendu") return false;
      const left = daysUntil(s.expiryDate);
      if (left < 0) return true;
      const limit = s.period === "Annuel" ? 30 : 10;
      return left <= limit;
    });
  }, [schools]);

  function login(e: React.FormEvent) {
    e.preventDefault();
    if (email.trim().toLowerCase() === ADMIN_EMAIL && password === "admin123") {
      setLoginError("");
      setStatus("");
      setLoggedIn(true);
      setView("schools");
    } else {
      setStatus("");
      setLoginError("Email ou mot de passe incorrect. Vérifiez vos identifiants.");
    }
  }

  async function restoreAdmin() {
    if (busy) return;
    setBusy(true);
    setLoginError("");
    setStatus("");
    try {
      if (!adminExists) {
        await callApi("records.create", {
          collection: "admin_accounts",
          value: { email: ADMIN_EMAIL, label: "Compte Admin" },
          idempotency_key: "admin-account-v1",
        });
        setAdminExists(true);
      }
      setEmail(ADMIN_EMAIL);
      setPassword("");
      setShowPass(false);
      setStatus("Compte Admin rétabli.");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "La restauration a échoué.");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(school: School) {
    setSuccessMsg("");
    setSaveError("");
    setFormError("");
    setEditingSlug(school.slug);
    setDraft({ amount: String(school.fee), currency: school.currency, period: school.period, reason: "" });
  }

  function requestSave(school: School) {
    const amount = Number(draft.amount);
    if (draft.amount.trim() === "" || !Number.isFinite(amount) || amount < 0) {
      setFormError("Entrez un montant valide, 0 ou plus.");
      return;
    }
    setFormError("");
    setConfirming({ school, draft: { ...draft }, amount });
  }

  async function confirmSave() {
    if (!confirming || saving) return;
    const { school, draft: d, amount } = confirming;
    setSaving(true);
    setSaveError("");
    setSuccessMsg("");
    try {
      const nextValue = {
        slug: school.slug,
        name: school.name,
        fee: amount,
        currency: d.currency,
        period: d.period,
        status: school.status,
        expiryDate: school.expiryDate,
        reason: d.reason.trim(),
      };
      if (school.recordId) {
        await callApi("records.replace", { collection: "school_subscriptions", id: school.recordId, value: nextValue });
      } else {
        await callApi("records.create", {
          collection: "school_subscriptions",
          value: nextValue,
          idempotency_key: `school-subscription-${school.slug}`,
        });
      }
      const at = new Date().toISOString();
      await callApi("records.create", {
        collection: "subscription_journal",
        value: {
          schoolName: school.name,
          schoolSlug: school.slug,
          oldFee: school.fee,
          oldCurrency: school.currency,
          oldPeriod: school.period,
          newFee: amount,
          newCurrency: d.currency,
          newPeriod: d.period,
          reason: d.reason.trim(),
          actor: "Admin",
          at,
        },
        idempotency_key: `journal-${school.slug}-${at}`,
      });
      await reloadRecords();
      setSuccessMsg(`Frais d’abonnement de ${school.name} modifié : ${formatAmount(amount, d.currency)} / ${d.period}.`);
      setEditingSlug(null);
      setConfirming(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "L’enregistrement a échoué.");
      setConfirming(null);
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    setLoggedIn(false);
    setPassword("");
    setEditingSlug(null);
    setConfirming(null);
    setSuccessMsg("");
    setView("schools");
  }

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }} className={loggedIn ? "shell admin-shell" : "shell"}>
      {loggedIn ? (
        <>
        <header className="admin-header" data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }}>
          <div>
            <p className="admin-kicker">SchoolManager RDC</p>
            <h1>Espace Admin</h1>
            <p className="admin-email">{ADMIN_EMAIL}</p>
          </div>
          <button type="button" className="logout-btn" onClick={logout}><LogOut size={16} /> Déconnexion</button>
        </header>

        <main className="admin-main">
          {alerts.length > 0 && (
            <section className="alert-banner" aria-label="Alertes d’expiration">
              <div className="alert-title"><Bell size={18} /> Abonnements proches de l’expiration</div>
              <ul>
                {alerts.map((s) => {
                  const left = daysUntil(s.expiryDate);
                  return (
                    <li key={s.slug}>
                      <strong className="[overflow-wrap:anywhere]">{s.name}</strong> — {left < 0 ? "expiré" : left === 0 ? "expire aujourd’hui" : `expire dans ${left} jour${left > 1 ? "s" : ""}`} · {formatDate(s.expiryDate)}
                    </li>
                  );
                })}
              </ul>
              <p className="alert-note">Alerte : annuel dans 1 mois, mensuel dans 10 jours. Visible par l’admin et le directeur.</p>
            </section>
          )}

          <nav className="admin-tabs" aria-label="Sections de l’espace Admin">
            <button type="button" className={view === "schools" ? "tab active" : "tab"} onClick={() => setView("schools")}>Écoles / Abonnements</button>
            <button type="button" className={view === "journal" ? "tab active" : "tab"} onClick={() => setView("journal")}>Journal des modifications</button>
          </nav>

          {loadingData && <p className="muted-line">Chargement des abonnements…</p>}
          {dataError && <div className="err" role="alert">{dataError}</div>}
          {saveError && <div className="err" role="alert">{saveError}</div>}
          {successMsg && <div className="success" role="status">{successMsg}</div>}

          {view === "schools" ? (
            <section aria-label="Écoles et abonnements">
              <p className="section-intro">Chaque école a son propre frais. Modifier une école ne change pas les autres.</p>
              <div className="school-grid">
                {schools.map((school) => {
                  const st = effectiveStatus(school);
                  const left = daysUntil(school.expiryDate);
                  const near = school.status !== "Suspendu" && left >= 0 && left <= (school.period === "Annuel" ? 30 : 10);
                  const isEditing = editingSlug === school.slug;
                  return (
                    <article className="school-card" key={school.slug}>
                      <div className="school-top">
                        <h2 className="[overflow-wrap:anywhere]">{school.name}</h2>
                        <span className={`status status-${st === "Actif" ? "active" : st === "Expiré" ? "expired" : "suspended"}`}>{st}</span>
                      </div>
                      <p className="fee-line"><span className="fee-amount">{formatAmount(school.fee, school.currency)}</span><span className="fee-period"> / {school.period}</span></p>
                      <p className="meta-line">Devise : <strong>{school.currency}</strong> · Période : <strong>{school.period}</strong></p>
                      <p className="meta-line">Expire le {formatDate(school.expiryDate)} {left < 0 ? "· expiré" : left === 0 ? "· aujourd’hui" : `· dans ${left} jour${left > 1 ? "s" : ""}`}</p>
                      {near && <p className="near-alert"><Bell size={14} /> Expiration proche — alerte admin et directeur.</p>}
                      {left < 0 && school.status !== "Suspendu" && <p className="near-alert expired-alert">Abonnement expiré.</p>}

                      {!isEditing ? (
                        <button type="button" className="edit-btn" onClick={() => startEdit(school)}><Pencil size={16} /> Modifier le frais</button>
                      ) : (
                        <div className="edit-form">
                          <p className="edit-title">Modifier le frais — {school.name}</p>
                          <label className="label" htmlFor={`amount-${school.slug}`}>Montant</label>
                          <input className="field" id={`amount-${school.slug}`} type="number" min="0" step="any" inputMode="decimal" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
                          <div className="two-cols">
                            <div>
                              <label className="label" htmlFor={`currency-${school.slug}`}>Devise</label>
                              <select className="field" id={`currency-${school.slug}`} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value as Currency })}><option value="CDF">CDF</option><option value="USD">USD</option></select>
                            </div>
                            <div>
                              <label className="label" htmlFor={`period-${school.slug}`}>Période</label>
                              <select className="field" id={`period-${school.slug}`} value={draft.period} onChange={(e) => setDraft({ ...draft, period: e.target.value as Period })}><option value="Mensuel">Mensuel</option><option value="Annuel">Annuel</option></select>
                            </div>
                          </div>
                          <label className="label" htmlFor={`reason-${school.slug}`}>Motif / Remarque <span className="optional">(optionnel)</span></label>
                          <textarea className="field textarea" id={`reason-${school.slug}`} rows={2} value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} placeholder="Ex. Ajustement décidé avec l’école" />
                          {formError && <div className="err" role="alert">{formError}</div>}
                          <div className="form-actions">
                            <button type="button" className="btn-primary small" onClick={() => requestSave(school)} disabled={saving}>Enregistrer</button>
                            <button type="button" className="cancel-btn" onClick={() => { setEditingSlug(null); setFormError(""); }}>Annuler</button>
                          </div>
                          <p className="form-note">Seul le frais de cette école sera modifié.</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ) : (
            <section aria-label="Journal des modifications">
              <p className="section-intro">Chaque modification enregistre qui, quoi, quand et pour quelle école.</p>
              {journal.length === 0 ? (
                <p className="muted-line">Aucune modification enregistrée pour le moment.</p>
              ) : (
                <ol className="journal-list">
                  {journal.map((entry) => (
                    <li className="journal-item" key={entry.id}>
                      <div className="journal-head"><strong className="[overflow-wrap:anywhere]">{entry.schoolName}</strong><span>{formatDateTime(entry.at)}</span></div>
                      <p>Admin : {formatAmount(entry.oldFee, entry.oldCurrency)} / {entry.oldPeriod} → <strong>{formatAmount(entry.newFee, entry.newCurrency)} / {entry.newPeriod}</strong></p>
                      {entry.reason && <p className="journal-reason">Motif : <span className="[overflow-wrap:anywhere]">{entry.reason}</span></p>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </main>

        {confirming && (
          <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <div className="overlay-scroll">
              <div className="overlay-panel">
                <div className="overlay-head"><h2 id="confirm-title">Confirmer la modification ?</h2><button type="button" className="icon-btn" aria-label="Fermer la confirmation" onClick={() => setConfirming(null)}><X size={18} /></button></div>
                <p className="[overflow-wrap:anywhere]">Tu veux changer le frais de <strong>{confirming.school.name}</strong> de <strong>{formatAmount(confirming.school.fee, confirming.school.currency)} / {confirming.school.period}</strong> à <strong>{formatAmount(confirming.amount, confirming.draft.currency)} / {confirming.draft.period}</strong> ?</p>
                {confirming.draft.reason.trim() && <p className="[overflow-wrap:anywhere]">Motif : {confirming.draft.reason.trim()}</p>}
                <div className="form-actions">
                  <button type="button" className="btn-primary small" onClick={confirmSave} disabled={saving}>{saving ? "Enregistrement…" : "Oui"}</button>
                  <button type="button" className="cancel-btn" onClick={() => setConfirming(null)} disabled={saving}>Non</button>
                </div>
              </div>
            </div>
          </div>
        )}
        </>
      ) : (
      <main className="login-wrap">
        <section className="hero" aria-label="SchoolManager RDC">
          <div className="shield-frame">
            {logoFailed ? (
              <div className="logo-fallback" role="img" aria-label="SchoolManager RDC">SchoolManager RDC</div>
            ) : (
              <img className="shield-big" src={shieldUrl} alt="Bouclier SchoolManager RDC" onError={() => setLogoFailed(true)} />
            )}
          </div>
        </section>
        <p className="slogan">Gérer son école, simplement.</p>
        <section className="login-card" aria-label="Connexion">
          <h1 className="sr-only">Connexion</h1>
          <form onSubmit={login}>
            <label className="label" htmlFor="email">Email</label>
            <input className="field" id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label className="label" htmlFor="password">Mot de passe</label>
            <div className="pass-wrap">
              <input className="field" id="password" type={showPass ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="eye" aria-label={showPass ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPass((v) => !v)}>{showPass ? <EyeOff size={20} /> : <Eye size={20} />}</button>
            </div>
            {loginError && <div className="err" role="alert">{loginError}</div>}
            {status && <div className="success" role="status">{status}</div>}
            <button className="btn-primary" type="submit">Se connecter</button>
            <button type="button" className="restore-link" onClick={restoreAdmin} disabled={busy}>Compte Admin introuvable ? Restaurer le compte Admin</button>
          </form>
        </section>
      </main>
      )}
    </div>
  );
}
